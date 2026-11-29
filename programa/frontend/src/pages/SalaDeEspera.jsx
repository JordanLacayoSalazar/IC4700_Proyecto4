import { useCallback, useEffect, useRef, useState } from 'react'
import { Alert, Box, Button, Typography } from '@mui/material'
import ArrowBackIcon from '@mui/icons-material/ArrowBack'
import BlockIcon from '@mui/icons-material/Block'
import ContentCopyIcon from '@mui/icons-material/ContentCopy'
import EditIcon from '@mui/icons-material/Edit'
import FormularioPartida from '../components/FormularioPartida.jsx'
import Modal from '../components/Modal.jsx'
import TableroJuego from '../components/TableroJuego.jsx'
import PartidaApi from '../api/PartidaApi.js'
import useNotificaciones from '../notificaciones/useNotificaciones.js'
import Utilidades from '../utils/Utilidades.js'
import './styles/SalaDeEspera.css'

/*
 * Entradas: fecha de expiración enviada por el servidor.
 * Salidas: segundos enteros restantes, con mínimo de cero.
 * Restricciones: la entrada debe ser una fecha que Date pueda interpretar.
 * Objetivo: mostrar el mismo límite de espera que usa el servidor para cancelar la partida.
 */
function calcularSegundosRestantes(fechaExpiracion) {
  const instanteExpiracion = new Date(fechaExpiracion).getTime()
  if (!Number.isFinite(instanteExpiracion)) return 0
  return Math.max(0, Math.ceil((instanteExpiracion - Date.now()) / 1000))
}

/*
 * Entradas: resumen de partida enviado por el servidor.
 * Salidas: objeto { tipoJuego, valorObjetivo, tematica, cantidadJugadores }.
 * Restricciones: el resumen debe incluir esos cuatro campos.
 * Objetivo: separar la configuración editable del resto de datos de la sala.
 */
function extraerConfiguracion(resumenPartida) {
  return {
    tipoJuego: resumenPartida.tipoJuego,
    valorObjetivo: resumenPartida.valorObjetivo,
    tematica: resumenPartida.tematica,
    cantidadJugadores: resumenPartida.cantidadJugadores,
  }
}

/*
 * Entradas: dos configuraciones de partida.
 * Salidas: true si alguno de sus campos es distinto.
 * Restricciones: ambas deben venir de extraerConfiguracion.
 * Objetivo: detectar cuándo el anfitrión cambió la partida para avisar a los demás.
 */
function configuracionCambio(anterior, nueva) {
  return Object.keys(nueva).some((campo) => anterior[campo] !== nueva[campo])
}

/*
 * Entradas: partida creada por el servidor y función para volver al menú.
 * Salidas: código copiable, tiempo restante y confirmación de salida para el último jugador.
 * Restricciones: partida debe incluir código y fechaExpiracion válidos; necesita conexión con el servidor.
 * Objetivo: mantener al jugador en la sala mientras espera y liberar el espacio al retirarse.
 */
function SalaDeEspera({ partida, nickname, onVolver }) {
  const [segundosRestantes, setSegundosRestantes] = useState(() => calcularSegundosRestantes(partida.fechaExpiracion))
  const [cantidadJugadores, setCantidadJugadores] = useState(partida.jugadoresUnidos.length)
  const [configuracion, setConfiguracion] = useState(() => extraerConfiguracion(partida))
  const configuracionRef = useRef(configuracion)
  const [anfitrion, setAnfitrion] = useState(partida.anfitrion ?? partida.jugadoresUnidos[0])
  const [opcionesEdicion, setOpcionesEdicion] = useState(null)
  const [abriendoEdicion, setAbriendoEdicion] = useState(false)
  const [coloresPartida, setColoresPartida] = useState(partida.colorPorNickname)
  const [colorSeleccionado, setColorSeleccionado] = useState(partida.colorPorNickname[nickname] || '')
  const [modalUltimoJugadorAbierto, setModalUltimoJugadorAbierto] = useState(false)
  const [modalCancelacionAbierto, setModalCancelacionAbierto] = useState(false)
  const modalCancelacionMostradoRef = useRef(false)
  const { notificar } = useNotificaciones()
  const [mensaje, setMensaje] = useState('')
  const [mensajeCopia, setMensajeCopia] = useState('')
  const [saliendo, setSaliendo] = useState(false)
  const [tableroCargado, setTableroCargado] = useState(null)
  const [entrando, setEntrando] = useState(false)
  const [objetivoPartida, setObjetivoPartida] = useState({
    tipoJuego: partida.tipoJuego,
    valorObjetivo: partida.valorObjetivo,
    fechaFinJuego: null,
    tiempoRestanteSegundos: null,
  })

  /*
   * Entradas: ninguna.
   * Salidas: copia el código o informa si el navegador no permite copiarlo.
   * Restricciones: requiere API Clipboard disponible en un contexto seguro.
   * Objetivo: facilitar que el creador comparta el código de la sala.
   */
  async function copiarCodigo() {
    try {
      await navigator.clipboard.writeText(partida.codigo)
      setMensajeCopia('Código copiado.')
    } catch {
      setMensajeCopia('No se pudo copiar automáticamente; selecciona el código.')
    }
  }

  /*
   * Entradas: ninguna.
   * Salidas: abre una sola vez el aviso de cancelación, moviendo el foco fuera del fondo.
   * Restricciones: se ejecuta cuando el temporizador local o el servidor detectan la expiración.
   * Objetivo: evitar ocultar con aria-hidden un botón de fondo que aún conserve el foco.
   */
  const mostrarAvisoCancelacion = useCallback(() => {
    if (modalCancelacionMostradoRef.current) return

    Utilidades.quitarFocoActivo()
    modalCancelacionMostradoRef.current = true
    setOpcionesEdicion(null)
    setModalCancelacionAbierto(true)
    notificar(`La partida ${partida.codigo} fue cancelada por tiempo de espera.`, 'warning')
  }, [notificar, partida.codigo])

  /*
   * Entradas: color hexadecimal elegido en la paleta.
   * Salidas: reserva el color en el servidor y actualiza los colores visibles.
   * Restricciones: el jugador debe pertenecer a la sala y el color debe seguir libre.
   * Objetivo: asignar un color único a la serpiente del jugador.
   */
  async function seleccionarColor(color) {
    setMensaje('')
    const respuesta = await PartidaApi.seleccionarColor(partida.codigo, color)

    if (!respuesta.valido) {
      setMensaje(respuesta.mensaje || 'No se pudo reservar ese color.')
      return
    }

    setColoresPartida(respuesta.partida.colorPorNickname)
    setColorSeleccionado(respuesta.partida.colorPorNickname[nickname])
  }

  /*
   * Entradas: ninguna.
   * Salidas: carga las opciones del servidor y muestra el formulario de edición.
   * Restricciones: solo se ofrece al anfitrión mientras la partida está en espera.
   * Objetivo: permitir cambiar la configuración de la partida ya creada.
   */
  async function abrirEdicion() {
    setMensaje('')
    setAbriendoEdicion(true)
    const respuesta = await PartidaApi.obtenerOpcionesCreacion()
    setAbriendoEdicion(false)
    if (!respuesta.valido) {
      setMensaje(respuesta.mensaje || 'No se pudieron cargar las opciones de la partida.')
      return
    }
    setOpcionesEdicion(respuesta.opciones)
  }

  /*
   * Entradas: nueva configuración elegida en el formulario.
   * Salidas: respuesta del servidor; si es válida, vuelve a la sala con los datos actualizados.
   * Restricciones: el servidor rechaza la edición si el jugador ya no es el anfitrión.
   * Objetivo: guardar los cambios de la partida en el servidor.
   */
  async function guardarEdicion(datosPartida) {
    const respuesta = await PartidaApi.editarPartida(partida.codigo, datosPartida)
    if (respuesta.valido) {
      const nuevaConfiguracion = extraerConfiguracion(respuesta.partida)
      configuracionRef.current = nuevaConfiguracion
      setConfiguracion(nuevaConfiguracion)
      setOpcionesEdicion(null)
      notificar('La partida se actualizó.', 'success')
    }
    return respuesta
  }

  /*
   * Entradas: ninguna.
   * Salidas: solicita al servidor cargar el tablero y recibe el resultado compartido.
   * Restricciones: la sala debe estar llena y todos los jugadores deben tener un color.
   * Objetivo: ejecutar RF-09 desde el botón Entrar una vez completada la sala.
   */
  async function entrarAlJuego() {
    setEntrando(true)
    setMensaje('')

    try {
      const respuesta = await PartidaApi.entrarAPartida(partida.codigo)
      if (!respuesta.valido) {
        setMensaje(respuesta.mensaje || 'No se pudo cargar el tablero.')
        return
      }

      setTableroCargado(respuesta.tablero)
      setObjetivoPartida(respuesta.objetivoPartida)
    } catch {
      setMensaje('No se pudo conectar con el servidor para cargar el tablero.')
    } finally {
      setEntrando(false)
    }
  }

  /*
   * Entradas: ninguna.
   * Salidas: solicita al servidor retirar al jugador de la sala y vuelve al menú si tuvo éxito.
   * Restricciones: partida debe seguir esperando y el jugador debe pertenecer a ella.
   * Objetivo: liberar su cupo y permitir que el servidor elimine la partida si quedó vacía.
   */
  async function retirarseDeLaSala() {
    setSaliendo(true)
    setMensaje('')

    try {
      const respuesta = await PartidaApi.salirDeSalaEspera(partida.codigo)
      if (!respuesta.valido) {
        setMensaje(respuesta.mensaje || 'No se pudo salir de la sala.')
        return
      }

      onVolver()
    } catch {
      setMensaje('No se pudo conectar con el servidor para salir de la sala.')
    } finally {
      setSaliendo(false)
      setModalUltimoJugadorAbierto(false)
    }
  }

  /*
   * Entradas: ninguna.
   * Salidas: abre la advertencia si el jugador es el último; en otro caso ejecuta la salida.
   * Restricciones: la cantidad de jugadores se mantiene con las actualizaciones de la sala.
   * Objetivo: advertir si la salida del último jugador eliminará la partida.
   */
  function solicitarRetiro() {
    if (cantidadJugadores <= 1) {
      Utilidades.quitarFocoActivo()
      setModalUltimoJugadorAbierto(true)
      return
    }

    retirarseDeLaSala()
  }

  useEffect(() => {
    const intervalo = window.setInterval(() => {
      const restantes = calcularSegundosRestantes(partida.fechaExpiracion)
      setSegundosRestantes(restantes)

      if (restantes === 0) {
        window.clearInterval(intervalo)
        mostrarAvisoCancelacion()
      }
    }, 1000)

    return () => window.clearInterval(intervalo)
  }, [partida.fechaExpiracion, mostrarAvisoCancelacion])

  useEffect(() => {
    let componenteActivo = true

    /*
     * Entradas: resumen de partida enviado por el servidor mediante Socket.IO.
     * Salidas: actualiza la cantidad de jugadores y los colores asociados a la sala actual.
     * Restricciones: solo procesa el resumen si el componente sigue activo y el código coincide con esta partida.
     * Objetivo: reflejar en vivo los cambios de jugadores y colores en la sala de espera.
     */
    function actualizarSala(partidaActualizada) {
      if (!componenteActivo || partidaActualizada.codigo !== partida.codigo) return

      setCantidadJugadores(partidaActualizada.cantidadJugadoresUnidos)
      setColoresPartida(partidaActualizada.colorPorNickname)
      setColorSeleccionado(partidaActualizada.colorPorNickname[nickname] || '')

      const nuevoAnfitrion = partidaActualizada.anfitrion ?? partidaActualizada.jugadoresUnidos[0]
      const nuevaConfiguracion = extraerConfiguracion(partidaActualizada)
      if (configuracionCambio(configuracionRef.current, nuevaConfiguracion) && nuevoAnfitrion !== nickname) {
        notificar('El anfitrión cambió la configuración de la partida.', 'info')
      }
      configuracionRef.current = nuevaConfiguracion
      setConfiguracion(nuevaConfiguracion)
      setAnfitrion(nuevoAnfitrion)
      if (nuevoAnfitrion !== nickname) setOpcionesEdicion(null)
    }

    /*
     * Entradas: datos del evento de cancelación enviado por el servidor.
     * Salidas: abre el modal de cancelación cuando el evento corresponde a esta partida.
     * Restricciones: el componente debe seguir activo y el código recibido debe coincidir con la partida actual.
     * Objetivo: informar al jugador cuando vence el tiempo de espera.
     */
    function informarCancelacionPartida(datosCancelacion) {
      if (!componenteActivo || datosCancelacion.codigo !== partida.codigo) return
      mostrarAvisoCancelacion()
    }

    /*
     * Entradas: tablero emitido por el servidor para una partida.
     * Salidas: cambia la sala de espera al tablero compartido si corresponde.
     * Restricciones: el código recibido debe coincidir con la partida actual.
     * Objetivo: sincronizar RF-09 para que todos los participantes carguen el tablero al mismo tiempo.
     */
    function cargarTableroCompartido(datosJuego) {
      if (!componenteActivo || datosJuego.codigo !== partida.codigo) return
      setTableroCargado(datosJuego.tablero)
      setObjetivoPartida(datosJuego.objetivoPartida)
    }

    PartidaApi.escucharActualizacionSala(actualizarSala)
    PartidaApi.escucharCancelacionPartida(informarCancelacionPartida)
    PartidaApi.escucharCargaJuego(cargarTableroCompartido)

    return () => {
      componenteActivo = false
      PartidaApi.dejarDeEscucharActualizacionSala(actualizarSala)
      PartidaApi.dejarDeEscucharCancelacionPartida(informarCancelacionPartida)
      PartidaApi.dejarDeEscucharCargaJuego(cargarTableroCompartido)
    }
  }, [partida.codigo, nickname, mostrarAvisoCancelacion, notificar])

  const paletaColores = partida.paletaColores

  const jugadoresSala = Object.entries(coloresPartida)
  const espaciosLibres = Math.max(0, configuracion.cantidadJugadores - jugadoresSala.length)
  const todosTienenColor = Object.values(coloresPartida).every((color) => Boolean(color))
  const puedeEntrar = cantidadJugadores === configuracion.cantidadJugadores && todosTienenColor
  const esAnfitrion = anfitrion === nickname

  const minutos = String(Math.floor(segundosRestantes / 60)).padStart(2, '0')
  const segundos = String(segundosRestantes % 60).padStart(2, '0')

  if (tableroCargado) {
    return (
      <TableroJuego
        tablero={tableroCargado}
        codigoPartida={partida.codigo}
        nickname={nickname}
        cantidadJugadores={configuracion.cantidadJugadores}
        objetivoPartida={objetivoPartida}
        onVolver={onVolver}
      />
    )
  }

  if (opcionesEdicion) {
    return (
      <FormularioPartida
        opciones={opcionesEdicion}
        valoresIniciales={configuracion}
        textoEnviar="Guardar cambios"
        onEnviar={guardarEdicion}
      >
        <Box className="encabezado-creacion">
          <Button className="volver-creacion" startIcon={<ArrowBackIcon />} onClick={() => setOpcionesEdicion(null)}>
            Volver a la sala
          </Button>
          <Typography component="h2">Editar partida {partida.codigo}</Typography>
          <Typography component="p">Los cambios se aplican para todos los jugadores de la sala.</Typography>
        </Box>
      </FormularioPartida>
    )
  }

  return (
    <Box className="sala-espera">
      <Typography component="p" className="etiqueta-sala-espera">SALA DE ESPERA</Typography>
      <Typography component="p" className="codigo-sala-espera">{partida.codigo}</Typography>
      <Button
        className="boton-juego boton-copiar-sala"
        variant="outlined"
        startIcon={<ContentCopyIcon />}
        onClick={copiarCodigo}
      >
        Copiar código
      </Button>
      <Box className="configuracion-sala-espera">
        <Typography component="p">
          <span>Modo</span>
          {configuracion.tipoJuego === 'tiempo'
            ? `Tiempo · ${configuracion.valorObjetivo} min`
            : `Largo · meta ${configuracion.valorObjetivo} celdas`}
        </Typography>
        <Typography component="p">
          <span>Temática</span>
          {configuracion.tematica}
        </Typography>
        {esAnfitrion && (
          <Button
            className="boton-juego boton-copiar-sala"
            variant="outlined"
            startIcon={<EditIcon />}
            onClick={abrirEdicion}
            disabled={abriendoEdicion}
          >
            {abriendoEdicion ? 'Cargando...' : 'Editar partida'}
          </Button>
        )}
      </Box>
      <Typography component="p" className="temporizador-sala-espera">
        Tiempo para iniciar: <span>{minutos}:{segundos}</span>
      </Typography>
      <Box className="jugadores-sala-espera">
        <Typography component="p" className="contador-jugadores-sala" role="status" aria-live="polite">
          {cantidadJugadores} de {configuracion.cantidadJugadores} jugadores
        </Typography>
        <Box component="ul" className="lista-jugadores-sala">
          {jugadoresSala.map(([nicknameJugador, colorJugador], indice) => (
            <Box component="li" key={nicknameJugador} className="jugador-sala">
              <Box
                component="span"
                className={`color-jugador-sala ${colorJugador ? '' : 'color-jugador-pendiente'}`}
                style={colorJugador ? { backgroundColor: colorJugador } : undefined}
                aria-hidden="true"
              />
              <Typography component="span" className="nombre-jugador-sala">
                {nicknameJugador}
                {nicknameJugador === nickname && ' (tú)'}
              </Typography>
              {(indice === 0 || !colorJugador) && (
                <Typography component="span" className="detalle-jugador-sala">
                  {colorJugador ? 'Anfitrión' : 'Eligiendo color...'}
                </Typography>
              )}
            </Box>
          ))}
          {Array.from({ length: espaciosLibres }, (_, indice) => (
            <Box component="li" key={`libre-${indice}`} className="jugador-sala jugador-sala-libre">
              <Box component="span" className="color-jugador-sala color-jugador-pendiente" aria-hidden="true" />
              <Typography component="span" className="nombre-jugador-sala">Esperando jugador...</Typography>
            </Box>
          ))}
        </Box>
      </Box>
      <Box className="paleta-sala-espera" aria-label="Colores de serpiente">
        <Typography component="p" className="instruccion-color-sala">
          {colorSeleccionado ? 'Color de tu serpiente' : 'Elige el color de tu serpiente'}
        </Typography>
        <Box className="opciones-color-sala">
          {paletaColores.map((color) => {
            const colorOcupadoPorOtro = Object.entries(coloresPartida).some(
              ([nicknameJugador, colorJugador]) => nicknameJugador !== nickname && colorJugador === color,
            )

            return (
              <Button
                key={color}
                className={`muestra-color-sala ${colorSeleccionado === color ? 'color-sala-elegido' : ''}`}
                style={{ '--color-serpiente': color }}
                aria-label={`Elegir color ${color}`}
                title={colorOcupadoPorOtro ? 'Color ocupado' : color}
                disabled={colorOcupadoPorOtro}
                onClick={() => seleccionarColor(color)}
              >
                {colorOcupadoPorOtro && <BlockIcon className="icono-color-ocupado" />}
              </Button>
            )
          })}
        </Box>
      </Box>
      {mensajeCopia && <Typography component="p" className="mensaje-sala-espera">{mensajeCopia}</Typography>}
      {mensaje && <Alert severity="error">{mensaje}</Alert>}
      <Box className="acciones-sala-espera">
        <Button
          className="boton-juego boton-volver-sala"
          startIcon={<ArrowBackIcon />}
          onClick={solicitarRetiro}
          disabled={saliendo}
        >
          Volver al menú
        </Button>
        <Button
          className="boton-juego boton-entrar-sala"
          variant="contained"
          onClick={entrarAlJuego}
          disabled={!puedeEntrar || entrando}
        >
          {entrando ? 'Cargando tablero...' : puedeEntrar ? 'Entrar' : 'Esperando jugadores'}
        </Button>
      </Box>

      <Modal
        abierto={modalUltimoJugadorAbierto}
        titulo="¿Retirarte de la partida?"
        mensaje="Eres el último jugador en la sala. Si te retiras, la partida se eliminará."
        onCerrar={() => setModalUltimoJugadorAbierto(false)}
      >
        <Button className="boton-juego" onClick={() => setModalUltimoJugadorAbierto(false)}>
          Seguir esperando
        </Button>
        <Button className="boton-juego" variant="contained" onClick={retirarseDeLaSala} disabled={saliendo}>
          Retirarme
        </Button>
      </Modal>

      <Modal
        abierto={modalCancelacionAbierto}
        titulo="Partida cancelada"
        mensaje="Se agotó el tiempo de espera y la partida fue cancelada."
        onCerrar={onVolver}
      >
        <Button className="boton-juego" variant="contained" onClick={onVolver}>
          Volver al menú
        </Button>
      </Modal>
    </Box>
  )
}

export default SalaDeEspera
