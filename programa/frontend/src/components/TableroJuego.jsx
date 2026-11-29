import { useCallback, useContext, useEffect, useRef, useState } from 'react'
import { Box, Button, Typography } from '@mui/material'
import EmojiEventsIcon from '@mui/icons-material/EmojiEvents'
import HomeIcon from '@mui/icons-material/Home'
import LeaderboardIcon from '@mui/icons-material/Leaderboard'
import { AnimatePresence, motion } from 'motion/react'
import PartidaApi from '../api/PartidaApi.js'
import NavegacionContext from './NavegacionContext.js'
import useNotificaciones from '../notificaciones/useNotificaciones.js'
import './styles/TableroJuego.css'

/*
 * Entradas: segundos restantes calculados por el servidor.
 * Salidas: texto en formato minutos:segundos.
 * Restricciones: recibe un entero igual o mayor que cero.
 * Objetivo: presentar el tiempo de juego de manera legible para RF-17.
 */
function formatearTiempo(segundos) {
  const minutos = Math.floor(segundos / 60)
  const segundosRestantes = segundos % 60
  return `${String(minutos).padStart(2, '0')}:${String(segundosRestantes).padStart(2, '0')}`
}

/*
 * Entradas: evento del servidor ({ tipo, nickname, contra }) y nickname del jugador local.
 * Salidas: objeto { mensaje, severidad } o null si el evento no se reconoce.
 * Restricciones: tipo debe ser colision, veneno o abandono.
 * Objetivo: convertir los eventos de juego en avisos cortos que dicen quién chocó (RF-30).
 */
function crearAvisoEvento(evento, nicknameLocal) {
  const esLocal = evento.nickname === nicknameLocal
  if (evento.tipo === 'colision') {
    const contra = evento.contra === 'borde'
      ? 'con el borde'
      : evento.contra === 'sí misma' ? 'consigo misma' : `con ${evento.contra}`
    return {
      mensaje: esLocal ? `¡Chocaste ${contra}! Pulsa una flecha para seguir.` : `${evento.nickname} chocó ${contra}.`,
      severidad: esLocal ? 'warning' : 'info',
    }
  }
  if (evento.tipo === 'veneno') {
    return {
      mensaje: esLocal ? '¡Comiste veneno! Quedas inmóvil unos segundos.' : `${evento.nickname} comió veneno.`,
      severidad: esLocal ? 'warning' : 'info',
    }
  }
  if (evento.tipo === 'abandono') {
    return { mensaje: `${evento.nickname} abandonó la partida.`, severidad: 'info' }
  }
  return null
}

const DIRECCIONES = {
  arriba: { fila: -1, columna: 0 },
  abajo: { fila: 1, columna: 0 },
  izquierda: { fila: 0, columna: -1 },
  derecha: { fila: 0, columna: 1 },
}
const MAXIMO_DIRECCIONES_PENDIENTES = 3

/*
 * Entradas: dos vectores de dirección { fila, columna }.
 * Salidas: true si son iguales.
 * Restricciones: ambos vectores deben existir.
 * Objetivo: comparar direcciones igual que el servidor.
 */
function mismaDireccion(primera, segunda) {
  return primera.fila === segunda.fila && primera.columna === segunda.columna
}

/*
 * Entradas: dos vectores de dirección { fila, columna }.
 * Salidas: true si apuntan en sentidos contrarios.
 * Restricciones: ambos vectores deben ser cardinales.
 * Objetivo: descartar en el cliente los giros de 180 grados que el servidor ignoraría.
 */
function sonOpuestas(primera, segunda) {
  return primera.fila === -segunda.fila && primera.columna === -segunda.columna
}

/*
 * Entradas: cuerpo de una serpiente con al menos dos celdas.
 * Salidas: vector del último paso de la cabeza.
 * Restricciones: cuerpo[0] y cuerpo[1] deben ser adyacentes.
 * Objetivo: saber hacia dónde avanzó la serpiente para no girar contra su cuello.
 */
function obtenerDireccionMovimiento(cuerpo) {
  return { fila: cuerpo[0].fila - cuerpo[1].fila, columna: cuerpo[0].columna - cuerpo[1].columna }
}

/*
 * Entradas: serpiente serializada por el servidor y direcciones locales aún no reflejadas por él.
 * Salidas: lista de giros que la serpiente hará en los próximos movimientos.
 * Restricciones: si está detenida por choque, el servidor reinicia su cola con la primera flecha.
 * Objetivo: combinar la cola del servidor con las flechas recién pulsadas.
 */
function obtenerColaDirecciones(serpiente, direccionesLocales) {
  if (serpiente.detenidaPorColision) return direccionesLocales
  return [...(serpiente.direccionesPendientes || []), ...direccionesLocales]
}

/*
 * Entradas: serpiente serializada, direcciones locales pendientes y dirección nueva.
 * Salidas: true si el servidor aceptaría encolar la dirección.
 * Restricciones: replica las reglas de Tablero.cambiarDireccion en el backend.
 * Objetivo: mostrar el giro al instante solo cuando el servidor también lo aplicará.
 */
function puedeEncolarDireccion(serpiente, direccionesLocales, nuevaDireccion) {
  const tieneCuello = serpiente.cuerpo.length > 1
  if (serpiente.detenidaPorColision && direccionesLocales.length === 0) {
    return !(tieneCuello && sonOpuestas(nuevaDireccion, obtenerDireccionMovimiento(serpiente.cuerpo)))
  }

  const cola = obtenerColaDirecciones(serpiente, direccionesLocales)
  const referencia = cola.at(-1)
    || (tieneCuello ? obtenerDireccionMovimiento(serpiente.cuerpo) : serpiente.direccion)
  if (cola.length >= MAXIMO_DIRECCIONES_PENDIENTES) return false
  if (referencia && mismaDireccion(nuevaDireccion, referencia)) return false
  return !(tieneCuello && referencia && sonOpuestas(nuevaDireccion, referencia))
}

/*
 * Entradas: contexto 2D, cabeza de la serpiente, dirección hacia la que mira y tamaño de celda.
 * Salidas: dibuja dos ojos en la cabeza orientados hacia la dirección.
 * Restricciones: la dirección debe ser cardinal.
 * Objetivo: indicar hacia dónde se moverá cada serpiente.
 */
function dibujarOjos(contexto, cabeza, direccion, tamanoCelda) {
  const centroX = (cabeza.columna + 0.5) * tamanoCelda
  const centroY = (cabeza.fila + 0.5) * tamanoCelda
  const adelanteX = direccion.columna * tamanoCelda * 0.2
  const adelanteY = direccion.fila * tamanoCelda * 0.2
  const ladoX = -direccion.fila * tamanoCelda * 0.22
  const ladoY = direccion.columna * tamanoCelda * 0.22
  contexto.fillStyle = '#061009'
  for (const signo of [1, -1]) {
    contexto.beginPath()
    contexto.arc(centroX + adelanteX + ladoX * signo, centroY + adelanteY + ladoY * signo, tamanoCelda * 0.1, 0, Math.PI * 2)
    contexto.fill()
  }
}

const mensajesFinPartida = {
  tiempoAgotado: 'Se agotó el tiempo de juego.',
  metaAlcanzada: 'Se alcanzó la longitud meta.',
  serpientesEliminadas: 'Todas las serpientes fueron eliminadas.',
}

/*
 * Entradas: tablero serializado por el servidor y código de partida.
 * Salidas: canvas de juego o pantalla con los resultados finales ordenados por el servidor.
 * Restricciones: el tablero debe incluir un tamaño positivo y posiciones válidas.
 * Objetivo: dibujar RF-10 a RF-20, incluyendo fin de partida y resultados.
 */
function TableroJuego({
  tablero: tableroInicial,
  codigoPartida,
  nickname,
  cantidadJugadores,
  objetivoPartida: objetivoInicial,
  onVolver,
}) {
  const contenedorRef = useRef(null)
  const canvasRef = useRef(null)
  const [tablero, setTablero] = useState(tableroInicial)
  const tableroRef = useRef(tableroInicial)
  const entradasLocalesRef = useRef([])
  const [versionEntradas, setVersionEntradas] = useState(0)
  const [objetivoPartida, setObjetivoPartida] = useState(objetivoInicial)
  const [resultadoPartida, setResultadoPartida] = useState(null)
  const [estadoJuego, setEstadoJuego] = useState('esperandoListos')
  const [jugadoresListos, setJugadoresListos] = useState([])
  const [inicioEn, setInicioEn] = useState(null)
  const [segundosCuentaRegresiva, setSegundosCuentaRegresiva] = useState(0)
  const { notificar } = useNotificaciones()
  const { establecerPartidaEnJuego, abrirRanking } = useContext(NavegacionContext)

  /*
   * Entradas: ninguna.
   * Salidas: retira al jugador de la partida terminada en el servidor y vuelve al menú.
   * Restricciones: se usa desde la pantalla de resultados.
   * Objetivo: liberar de memoria la partida cuando todos sus jugadores salen (RF-31).
   */
  async function salirAlMenu() {
    await PartidaApi.salirDePartidas()
    onVolver()
  }

  useEffect(() => {
    establecerPartidaEnJuego(estadoJuego === 'terminada' ? null : codigoPartida)
    return () => establecerPartidaEnJuego(null)
  }, [estadoJuego, codigoPartida, establecerPartidaEnJuego])

  useEffect(() => {
    function actualizarEstado(datosJuego) {
      if (datosJuego.codigo !== codigoPartida) return
      for (const evento of datosJuego.eventos || []) {
        const aviso = crearAvisoEvento(evento, nickname)
        if (aviso) notificar(aviso.mensaje, aviso.severidad)
      }
      entradasLocalesRef.current = datosJuego.estado === 'enCurso'
        ? entradasLocalesRef.current.filter((entrada) => !entrada.confirmada)
        : []
      setEstadoJuego(datosJuego.estado)
      setJugadoresListos(datosJuego.jugadoresListos)
      setInicioEn(datosJuego.inicioEn)
      if (datosJuego.tablero) {
        tableroRef.current = datosJuego.tablero
        setTablero(datosJuego.tablero)
      }
      if (datosJuego.objetivoPartida) setObjetivoPartida(datosJuego.objetivoPartida)
      setResultadoPartida(datosJuego.resultadoPartida || null)
    }

    PartidaApi.escucharEstadoJuego(actualizarEstado)
    return () => PartidaApi.dejarDeEscucharEstadoJuego(actualizarEstado)
  }, [codigoPartida, nickname, notificar])

  useEffect(() => {
    if (estadoJuego !== 'cuentaRegresiva' || !inicioEn) return undefined

    function actualizarCuentaRegresiva() {
      setSegundosCuentaRegresiva(Math.max(0, Math.ceil((inicioEn - Date.now()) / 1000)))
    }

    actualizarCuentaRegresiva()
    const intervalo = window.setInterval(actualizarCuentaRegresiva, 100)
    return () => window.clearInterval(intervalo)
  }, [estadoJuego, inicioEn])

  const marcarListo = useCallback(async () => {
    const respuesta = await PartidaApi.marcarJugadorListo(codigoPartida)
    if (!respuesta.valido) {
      notificar(respuesta.mensaje || 'No se pudo confirmar que estás listo.', 'error')
    }
  }, [codigoPartida, notificar])

  const enviarDireccion = useCallback((nombreDireccion) => {
    const serpiente = tableroRef.current.serpientes[nickname]
    const nuevaDireccion = DIRECCIONES[nombreDireccion]
    if (!serpiente || serpiente.eliminada) return

    const direccionesLocales = entradasLocalesRef.current.map((entrada) => entrada.direccion)
    if (!puedeEncolarDireccion(serpiente, direccionesLocales, nuevaDireccion)) return

    const entrada = { direccion: nuevaDireccion, confirmada: false }
    entradasLocalesRef.current = [...entradasLocalesRef.current, entrada]
    setVersionEntradas((version) => version + 1)

    PartidaApi.cambiarDireccion(codigoPartida, nombreDireccion).then((respuesta) => {
      if (respuesta.valido && !respuesta.ignorado) {
        entrada.confirmada = true
        return
      }
      entradasLocalesRef.current = entradasLocalesRef.current.filter((otra) => otra !== entrada)
      setVersionEntradas((version) => version + 1)
    })
  }, [codigoPartida, nickname])

  useEffect(() => {
    function manejarTecla(evento) {
      if (evento.repeat) return
      if (evento.key.toLowerCase() === 'u' && estadoJuego === 'esperandoListos') {
        evento.preventDefault()
        marcarListo()
        return
      }

      const direcciones = {
        ArrowUp: 'arriba',
        ArrowDown: 'abajo',
        ArrowLeft: 'izquierda',
        ArrowRight: 'derecha',
      }
      const direccion = direcciones[evento.key]
      if (direccion && estadoJuego === 'enCurso') {
        evento.preventDefault()
        enviarDireccion(direccion)
      }
    }

    window.addEventListener('keydown', manejarTecla)
    return () => window.removeEventListener('keydown', manejarTecla)
  }, [estadoJuego, marcarListo, enviarDireccion])

  useEffect(() => {
    const contenedor = contenedorRef.current
    const canvas = canvasRef.current
    if (!contenedor || !canvas || !tablero) return undefined

    function dibujar() {
      const lado = Math.floor(contenedor.getBoundingClientRect().width)
      if (lado <= 0) return

      const escala = window.devicePixelRatio || 1
      canvas.width = lado * escala
      canvas.height = lado * escala
      canvas.style.width = `${lado}px`
      canvas.style.height = `${lado}px`

      const contexto = canvas.getContext('2d')
      contexto.setTransform(escala, 0, 0, escala, 0, 0)
      contexto.clearRect(0, 0, lado, lado)

      const tamanoCelda = lado / tablero.tamano
      contexto.fillStyle = '#101510'
      contexto.fillRect(0, 0, lado, lado)

      contexto.strokeStyle = '#2e3a32'
      contexto.lineWidth = 1
      for (let indice = 0; indice <= tablero.tamano; indice += 1) {
        const posicion = indice * tamanoCelda
        contexto.beginPath()
        contexto.moveTo(posicion, 0)
        contexto.lineTo(posicion, lado)
        contexto.stroke()
        contexto.beginPath()
        contexto.moveTo(0, posicion)
        contexto.lineTo(lado, posicion)
        contexto.stroke()
      }

      const direccionesLocales = entradasLocalesRef.current.map((entrada) => entrada.direccion)
      for (const [nicknameSerpiente, serpiente] of Object.entries(tablero.serpientes)) {
        if (serpiente.cuerpo.length === 0) continue
        const cola = nicknameSerpiente === nickname
          ? obtenerColaDirecciones(serpiente, direccionesLocales)
          : serpiente.direccionesPendientes || []
        const cabeza = serpiente.cuerpo[0]

        if (nicknameSerpiente === nickname && cola.length > 0) {
          const siguienteFila = cabeza.fila + cola[0].fila
          const siguienteColumna = cabeza.columna + cola[0].columna
          if (
            siguienteFila >= 0 && siguienteFila < tablero.tamano
            && siguienteColumna >= 0 && siguienteColumna < tablero.tamano
          ) {
            contexto.save()
            contexto.globalAlpha = 0.35
            contexto.fillStyle = serpiente.color || '#ffffff'
            contexto.fillRect(siguienteColumna * tamanoCelda, siguienteFila * tamanoCelda, tamanoCelda, tamanoCelda)
            contexto.restore()
          }
        }

        contexto.save()
        contexto.globalAlpha = serpiente.inmovilizadaHasta ? 0.4 : 1
        contexto.fillStyle = serpiente.color || '#ffffff'
        contexto.strokeStyle = '#061009'
        contexto.lineWidth = Math.max(1, tamanoCelda * 0.08)

        for (const [indiceCelda, celda] of serpiente.cuerpo.entries()) {
          contexto.fillStyle = (indiceCelda > 0 && serpiente.coloresCuerpo?.[indiceCelda]) || serpiente.color || '#ffffff'
          contexto.fillRect(
            celda.columna * tamanoCelda,
            celda.fila * tamanoCelda,
            tamanoCelda,
            tamanoCelda,
          )
          contexto.strokeRect(
            celda.columna * tamanoCelda,
            celda.fila * tamanoCelda,
            tamanoCelda,
            tamanoCelda,
          )
        }

        if (serpiente.direccion) dibujarOjos(contexto, cabeza, cola[0] || serpiente.direccion, tamanoCelda)
        contexto.restore()
      }

      for (const alimento of tablero.alimentos || []) {
        contexto.fillStyle = alimento.color || '#ff4b3e'
        contexto.beginPath()
        contexto.arc(
          (alimento.columna + 0.5) * tamanoCelda,
          (alimento.fila + 0.5) * tamanoCelda,
          tamanoCelda * 0.36,
          0,
          Math.PI * 2,
        )
        contexto.fill()
        if (alimento.color) {
          contexto.fillStyle = '#2f9e44'
          contexto.fillRect(
            (alimento.columna + 0.5) * tamanoCelda,
            (alimento.fila + 0.08) * tamanoCelda,
            tamanoCelda * 0.2,
            tamanoCelda * 0.16,
          )
        }
      }

      contexto.fillStyle = '#b14cff'
      contexto.strokeStyle = '#f5eaff'
      contexto.lineWidth = Math.max(1, tamanoCelda * 0.08)
      for (const veneno of tablero.venenos || []) {
        const centroX = (veneno.columna + 0.5) * tamanoCelda
        const centroY = (veneno.fila + 0.5) * tamanoCelda
        const radio = tamanoCelda * 0.38
        contexto.beginPath()
        contexto.moveTo(centroX, centroY - radio)
        contexto.lineTo(centroX + radio, centroY)
        contexto.lineTo(centroX, centroY + radio)
        contexto.lineTo(centroX - radio, centroY)
        contexto.closePath()
        contexto.fill()
        contexto.stroke()
      }
    }

    dibujar()
    const observador = new ResizeObserver(dibujar)
    observador.observe(contenedor)
    return () => observador.disconnect()
  }, [tablero, nickname, versionEntradas])

  return (
    <Box className={`vista-tablero-juego ${estadoJuego === 'terminada' ? 'vista-resultado-juego' : ''}`}>
      {estadoJuego === 'terminada' && resultadoPartida ? (
        <motion.div
          className="pantalla-resultado-partida"
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        >
          <Typography component="p" className="motivo-resultado">{mensajesFinPartida[resultadoPartida.motivoFin]}</Typography>
          <Box className="podio-ganadores" role="status">
            <EmojiEventsIcon className="icono-trofeo-resultado" />
            <Typography component="h2" className="titulo-ganadores">
              {resultadoPartida.ganadores.includes(nickname)
                ? (resultadoPartida.esEmpate ? '¡Empataste en primer lugar!' : '¡Ganaste!')
                : (resultadoPartida.esEmpate ? 'Empate' : 'Ganador')}
            </Typography>
            <Box className="lista-ganadores">
              {resultadoPartida.ganadores.length === 0 && (
                <Typography component="p" className="nombre-ganador">Sin ganador</Typography>
              )}
              {resultadoPartida.jugadores
                .filter((jugador) => resultadoPartida.ganadores.includes(jugador.nickname))
                .map((jugador) => (
                  <motion.div
                    key={jugador.nickname}
                    className="tarjeta-ganador"
                    style={{ '--color-ganador': jugador.color || '#0ed145' }}
                    initial={{ scale: 0.6, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ delay: 0.25, type: 'spring', stiffness: 260, damping: 18 }}
                  >
                    <Typography component="p" className="nombre-ganador">{jugador.nickname}</Typography>
                    <Typography component="p" className="largo-ganador">{jugador.largoFinal} celdas</Typography>
                  </motion.div>
                ))}
            </Box>
          </Box>
          <Box className="contenedor-tabla-resultados">
            <table className="tabla-resultados-partida">
              <caption>Clasificación final por largo de serpiente</caption>
              <thead>
                <tr>
                  <th scope="col">Puesto</th>
                  <th scope="col">Jugador</th>
                  <th scope="col">Largo final</th>
                  <th scope="col">Comida</th>
                  <th scope="col">Veneno</th>
                </tr>
              </thead>
              <tbody>
                {resultadoPartida.jugadores.map((jugador) => (
                  <tr
                    key={jugador.nickname}
                    className={resultadoPartida.ganadores.includes(jugador.nickname) ? 'fila-ganador' : ''}
                  >
                    <td>{jugador.puesto}</td>
                    <td>
                      <Box component="span" className="jugador-resultado">
                        <Box
                          component="span"
                          className="muestra-color-jugador-tablero"
                          style={{ backgroundColor: jugador.color || '#ffffff' }}
                          aria-hidden="true"
                        />
                        {jugador.nickname}
                        {jugador.nickname === nickname && ' (tú)'}
                      </Box>
                    </td>
                    <td>{jugador.largoFinal}</td>
                    <td>{jugador.alimentosComidos ?? 0}</td>
                    <td>{jugador.venenosComidos ?? 0}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Box>
          <Typography component="p">
            Partida {resultadoPartida.codigo} · Temática: {resultadoPartida.tematica}
          </Typography>
          <Box className="acciones-resultado">
            <Button className="boton-juego boton-resultado" variant="outlined" startIcon={<HomeIcon />} onClick={salirAlMenu}>
              Menú
            </Button>
            <Button className="boton-juego boton-resultado boton-resultado-principal" variant="contained" startIcon={<LeaderboardIcon />} onClick={abrirRanking}>
              Ranking
            </Button>
          </Box>
        </motion.div>
      ) : (
        <>
      <Typography component="h2">Partida {codigoPartida}</Typography>
      <Typography component="p">
        Tablero: {tablero.tamano} x {tablero.tamano} celdas
      </Typography>
      <Typography component="p" role="status">
        {estadoJuego === 'enCurso'
          ? 'Usa las flechas para dirigir tu serpiente. El veneno es morado.'
          : `Listos: ${jugadoresListos.length} / ${cantidadJugadores}`}
      </Typography>
      <Box className="zona-tablero-juego">
        <Box ref={contenedorRef} className="contenedor-tablero-juego">
          <canvas
            ref={canvasRef}
            aria-label={`Tablero de ${tablero.tamano} por ${tablero.tamano} celdas, con alimentos y veneno`}
          />
          <AnimatePresence>
            {(estadoJuego === 'esperandoListos' || estadoJuego === 'cuentaRegresiva') && (
              <motion.div
                key="capa-inicio"
                className="capa-inicio-tablero"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0, transition: { duration: 0.4 } }}
              >
                {estadoJuego === 'esperandoListos' ? (
                  jugadoresListos.includes(nickname) ? (
                    <>
                      <Typography component="p" className="titulo-capa-inicio">¡Listo!</Typography>
                      <Typography component="p" className="detalle-capa-inicio">Esperando a los demás jugadores...</Typography>
                    </>
                  ) : (
                    <>
                      <Typography component="p" className="titulo-capa-inicio">
                        Presiona <span className="tecla-capa-inicio">U</span>
                      </Typography>
                      <Typography component="p" className="detalle-capa-inicio">cuando estés listo para empezar</Typography>
                      <Button className="boton-juego boton-capa-inicio" variant="contained" onClick={marcarListo}>
                        Estoy listo
                      </Button>
                    </>
                  )
                ) : (
                  <AnimatePresence mode="popLayout">
                    <motion.p
                      key={segundosCuentaRegresiva}
                      className="numero-cuenta-regresiva"
                      role="status"
                      aria-live="assertive"
                      initial={{ scale: 1.8, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      exit={{ scale: 0.6, opacity: 0 }}
                      transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                    >
                      {segundosCuentaRegresiva > 0 ? segundosCuentaRegresiva : '¡Ya!'}
                    </motion.p>
                  </AnimatePresence>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </Box>
        <Box component="aside" className="panel-info-tablero-juego" aria-label="Estado de la partida">
          <Typography component="h3">Estado de la partida</Typography>
          {objetivoPartida.tipoJuego === 'tiempo' ? (
            <Typography component="p">
              {objetivoPartida.tiempoRestanteSegundos === null
                ? `Duración: ${objetivoPartida.valorObjetivo} min`
                : `Tiempo restante: ${formatearTiempo(objetivoPartida.tiempoRestanteSegundos)}`}
            </Typography>
          ) : (
            <Typography component="p">
              Meta de largo: {objetivoPartida.valorObjetivo} celdas
            </Typography>
          )}
          <Typography component="h4">Jugadores</Typography>
          <Box className="puntajes-tablero-juego" aria-label="Estadísticas de jugadores">
            {Object.entries(tablero.serpientes).map(([nicknameJugador, serpiente]) => (
              <Box key={nicknameJugador} className="fila-puntaje-jugador">
                <Box className="nombre-jugador-tablero">
                  <Box
                    component="span"
                    className="muestra-color-jugador-tablero"
                    style={{ backgroundColor: serpiente.color || '#ffffff' }}
                    aria-hidden="true"
                  />
                  <Typography component="span">{nicknameJugador}</Typography>
                </Box>
                <Typography component="p">Comida: {serpiente.alimentosComidos}</Typography>
                <Typography component="p">Veneno: {serpiente.venenosComidos}</Typography>
                <Typography component="p">Largo: {serpiente.cuerpo.length}</Typography>
                {serpiente.eliminada && <Typography component="p">Eliminada</Typography>}
                {!serpiente.eliminada && serpiente.detenidaPorColision && (
                  <Typography component="p">Detenida por choque; pulsa una flecha.</Typography>
                )}
                {!serpiente.eliminada && serpiente.inmovilizadaHasta && (
                  <Typography component="p">Inmovilizada por veneno.</Typography>
                )}
              </Box>
            ))}
          </Box>
        </Box>
      </Box>
        </>
      )}
    </Box>
  )
}

export default TableroJuego
