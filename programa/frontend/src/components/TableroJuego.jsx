import { useCallback, useEffect, useRef, useState } from 'react'
import { Alert, Box, Button, Typography } from '@mui/material'
import PartidaApi from '../api/PartidaApi.js'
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
  const [objetivoPartida, setObjetivoPartida] = useState(objetivoInicial)
  const [resultadoPartida, setResultadoPartida] = useState(null)
  const [estadoJuego, setEstadoJuego] = useState('esperandoListos')
  const [jugadoresListos, setJugadoresListos] = useState([])
  const [inicioEn, setInicioEn] = useState(null)
  const [segundosCuentaRegresiva, setSegundosCuentaRegresiva] = useState(0)
  const [mensajeError, setMensajeError] = useState('')

  useEffect(() => {
    function actualizarEstado(datosJuego) {
      if (datosJuego.codigo !== codigoPartida) return
      setEstadoJuego(datosJuego.estado)
      setJugadoresListos(datosJuego.jugadoresListos)
      setInicioEn(datosJuego.inicioEn)
      if (datosJuego.tablero) setTablero(datosJuego.tablero)
      if (datosJuego.objetivoPartida) setObjetivoPartida(datosJuego.objetivoPartida)
      setResultadoPartida(datosJuego.resultadoPartida || null)
    }

    PartidaApi.escucharEstadoJuego(actualizarEstado)
    return () => PartidaApi.dejarDeEscucharEstadoJuego(actualizarEstado)
  }, [codigoPartida])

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
    setMensajeError('')
    const respuesta = await PartidaApi.marcarJugadorListo(codigoPartida)
    if (!respuesta.valido) {
      setMensajeError(respuesta.mensaje || 'No se pudo confirmar que estás listo.')
    }
  }, [codigoPartida])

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
        PartidaApi.cambiarDireccion(codigoPartida, direccion)
      }
    }

    window.addEventListener('keydown', manejarTecla)
    return () => window.removeEventListener('keydown', manejarTecla)
  }, [codigoPartida, estadoJuego, marcarListo])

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

      for (const serpiente of Object.values(tablero.serpientes)) {
        contexto.fillStyle = serpiente.color || '#ffffff'
        contexto.strokeStyle = '#061009'
        contexto.lineWidth = Math.max(1, tamanoCelda * 0.08)

        for (const celda of serpiente.cuerpo) {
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
      }

      contexto.fillStyle = '#ff4b3e'
      for (const alimento of tablero.alimentos || []) {
        contexto.beginPath()
        contexto.arc(
          (alimento.columna + 0.5) * tamanoCelda,
          (alimento.fila + 0.5) * tamanoCelda,
          tamanoCelda * 0.36,
          0,
          Math.PI * 2,
        )
        contexto.fill()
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
  }, [tablero])

  return (
    <Box className={`vista-tablero-juego ${estadoJuego === 'terminada' ? 'vista-resultado-juego' : ''}`}>
      {estadoJuego === 'terminada' && resultadoPartida ? (
        <Box className="pantalla-resultado-partida">
          <Typography component="h2">Partida finalizada</Typography>
          <Typography component="p">{mensajesFinPartida[resultadoPartida.motivoFin]}</Typography>
          <Typography component="p">Temática: {resultadoPartida.tematica}</Typography>
          <Typography component="p">Código de partida: {resultadoPartida.codigo}</Typography>
          {resultadoPartida.esEmpate ? (
            <Typography component="p" role="status">
              Empate entre: {resultadoPartida.ganadores.join(', ')}
            </Typography>
          ) : (
            <Typography component="p" role="status">
              Ganador: {resultadoPartida.ganadores[0] || 'Sin ganador'}
            </Typography>
          )}
          <Box className="contenedor-tabla-resultados">
            <table className="tabla-resultados-partida">
              <caption>Clasificación final por largo de serpiente</caption>
              <thead>
                <tr>
                  <th scope="col">Puesto</th>
                  <th scope="col">Jugador</th>
                  <th scope="col">Largo final</th>
                  <th scope="col">Resultado</th>
                </tr>
              </thead>
              <tbody>
                {resultadoPartida.jugadores.map((jugador) => {
                  const esGanador = resultadoPartida.ganadores.includes(jugador.nickname)
                  return (
                    <tr key={jugador.nickname}>
                      <td>{jugador.puesto}</td>
                      <td>{jugador.nickname}</td>
                      <td>{jugador.largoFinal}</td>
                      <td>{esGanador ? (resultadoPartida.esEmpate ? 'Empate' : 'Ganador') : '—'}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </Box>
          <Button className="boton-juego" variant="contained" onClick={onVolver}>
            Volver
          </Button>
        </Box>
      ) : (
        <>
      <Typography component="h2">Partida {codigoPartida}</Typography>
      <Typography component="p">
        Tablero: {tablero.tamano} x {tablero.tamano} celdas
      </Typography>
      {estadoJuego === 'esperandoListos' && (
        <>
          <Typography component="p" role="status">
            Listos: {jugadoresListos.length} / {cantidadJugadores}. Presiona U para prepararte.
          </Typography>
          <Button
            className="boton-juego"
            variant="contained"
            onClick={marcarListo}
            disabled={jugadoresListos.includes(nickname)}
          >
            {jugadoresListos.includes(nickname) ? 'Estás listo' : 'Estoy listo (U)'}
          </Button>
        </>
      )}
      {estadoJuego === 'cuentaRegresiva' && (
        <Typography component="p" role="status" aria-live="polite">
          ¡Todos listos! La partida inicia en {segundosCuentaRegresiva}
        </Typography>
      )}
      {estadoJuego === 'enCurso' && (
        <Typography component="p" role="status">
          Partida en curso. Usa las flechas para dirigir tu serpiente. El veneno es morado.
        </Typography>
      )}
      {mensajeError && <Alert severity="error">{mensajeError}</Alert>}
      <Box className="zona-tablero-juego">
        <Box ref={contenedorRef} className="contenedor-tablero-juego">
          <canvas
            ref={canvasRef}
            aria-label={`Tablero de ${tablero.tamano} por ${tablero.tamano} celdas, con alimentos y veneno`}
          />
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
