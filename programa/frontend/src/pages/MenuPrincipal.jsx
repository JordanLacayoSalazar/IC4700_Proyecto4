import { useCallback, useEffect, useEffectEvent, useMemo, useRef, useState } from 'react'
import { Box, Button, Typography } from '@mui/material'
import LaunchIcon from '@mui/icons-material/Launch'
import { LayoutGroup, motion } from 'motion/react'
import NicknameApi from '../api/NicknameApi.js'
import PartidaApi from '../api/PartidaApi.js'
import crearPartidaImagen from '../assets/crear_partida.svg'
import unirsePartidaImagen from '../assets/unirse_partida.svg'
import verRankingImagen from '../assets/ver_ranking.svg'
import Layout from '../components/Layout.jsx'
import Modal from '../components/Modal.jsx'
import NavegacionContext from '../components/NavegacionContext.js'
import useNotificaciones from '../notificaciones/useNotificaciones.js'
import useSocket from '../socket/useSocket.js'
import Utilidades from '../utils/Utilidades.js'
import CrearPartida from './CrearPartida.jsx'
import UnirsePartida from './UnirsePartida.jsx'
import Ranking from './Ranking.jsx'
import './styles/MenuPrincipal.css'

const BotonMenu = motion.create(Button)
const ContenidoAnimado = motion.create(Box)
const ImagenOpcionAnimada = motion.create(Box)
const InterfazOpcionAnimada = motion.create(Box)

const opcionesMenu = [
  { numero: '01', titulo: 'Crear partida', descripcion: 'Configura una nueva partida.', imagen: crearPartidaImagen },
  { numero: '02', titulo: 'Unirse a una partida', descripcion: 'Encuentra una sala disponible.', imagen: unirsePartidaImagen },
  { numero: '03', titulo: 'Ver ranking', descripcion: 'Consulta los resultados históricos.', imagen: verRankingImagen },
]

/*
 * Entradas: nickname reservado y función onSalir para regresar a la pantalla de ingreso.
 * Salidas: pantalla del menú principal con opciones de juego y modal de confirmación de salida.
 * Restricciones: nickname debe ser el reservado por la conexión actual.
 * Objetivo: presentar las opciones principales del juego y permitir salir liberando el nickname con confirmación.
 */
function MenuPrincipal({ nickname, onSalir }) {
  const [modalAbandonoAbierto, setModalAbandonoAbierto] = useState(false)
  const [partidaEnJuego, setPartidaEnJuego] = useState(null)
  const { versionConexion } = useSocket()
  const { notificar } = useNotificaciones()
  const versionIngresoRef = useRef(versionConexion)
  const [opcionActivaId, setOpcionActivaId] = useState(null)
  const [tamanoImagenOrigen, setTamanoImagenOrigen] = useState(null)
  const [estadoTransicion, setEstadoTransicion] = useState('inactiva')
  const opcionPendienteRef = useRef(null)
  const escenarioRef = useRef(null)

  const partesRetornoListasRef = useRef({
    desaparecerInterfaz: false,
    moverImagen: false,
  })

  /*
   * Entradas: ninguna.
   * Salidas: restablece las partes pendientes, la opción activa, el estado de transición y el tamaño guardado.
   * Restricciones: ninguna.
   * Objetivo: limpiar la transición para mostrar las opciones del menú y preparar la apertura de otra opción.
   */
  function limpiarEstadoTransicion() {
    partesRetornoListasRef.current = { desaparecerInterfaz: false, moverImagen: false }
    setOpcionActivaId(null)
    setEstadoTransicion('inactiva')
    setTamanoImagenOrigen(null)
  }

  /*
   * Entradas: ninguna.
   * Salidas: limpia la transición cuando terminaron de desaparecer la interfaz y de moverse la imagen.
   * Restricciones: ambas propiedades de partesRetornoListasRef.current deben ser true.
   * Objetivo: evitar mostrar las tarjetas del menú antes de completar las dos animaciones de retorno.
   */
  function intentarTerminarRegreso() {
    const { desaparecerInterfaz, moverImagen } = partesRetornoListasRef.current
    if (!desaparecerInterfaz || !moverImagen) return

    const opcionPendiente = opcionPendienteRef.current
    opcionPendienteRef.current = null
    limpiarEstadoTransicion()
    if (!opcionPendiente) return

    const indiceOpcion = opcionesMenu.findIndex((opcion) => opcion.numero === opcionPendiente)
    const tarjeta = escenarioRef.current?.querySelectorAll('.tarjeta-menu')[indiceOpcion]
    if (tarjeta) capturarTamanoImagen(tarjeta)
    setOpcionActivaId(opcionPendiente)
  }

  /*
   * Entradas: ninguna.
   * Salidas: marca como completada la animación de desaparición de la interfaz y revisa si puede cerrar el retorno.
   * Restricciones: ninguna.
   * Objetivo: se llama al finalizar el fade out de la interfaz mientras se regresa al menú.
   *           Registra el fin de una de las dos animaciones paralelas de retorno.
   */
  function marcarInterfazLista() {
    partesRetornoListasRef.current.desaparecerInterfaz = true
    intentarTerminarRegreso()
  }

  /*
   * Entradas: ninguna.
   * Salidas: marca como completado el movimiento de la imagen y revisa si puede cerrar el retorno.
   * Restricciones: ninguna.
   * Objetivo: se llama al finalizar el desplazamiento de la imagen mientras se regresa al menú.
   *           Registra el fin de la segunda animación paralela de retorno.
   */
  function marcarImagenLista() {
    partesRetornoListasRef.current.moverImagen = true
    intentarTerminarRegreso()
  }

  /*
   * Entradas: contenedor, elemento HTML de la tarjeta seleccionada.
   * Salidas: guarda el ancho y el alto del marco de imagen en el estado del componente.
   * Restricciones: el contenedor debe incluir un elemento con la clase imagen-menu.
   * Objetivo: mantener el tamaño visual de la imagen cuando Motion la traslada con layoutId.
   */
  function capturarTamanoImagen(contenedor) {
    const marcoImagen = contenedor.querySelector('.imagen-menu')
    if (!marcoImagen) return

    const { width: ancho, height: alto } = marcoImagen.getBoundingClientRect()
    setTamanoImagenOrigen({ ancho, alto })
  }

  /*
   * Entradas: evento de clic y el identificador de la opción seleccionada.
   * Salidas: prepara el tamaño de la imagen y activa la interfaz correspondiente.
   * Restricciones: el evento debe provenir de una tarjeta que contenga .imagen-menu.
   * Objetivo: iniciar la transición compartida desde la tarjeta hacia el contenido de la opción.
   */
  function abrirOpcionConTransicion(evento, idOpcion) {
    limpiarEstadoTransicion()
    capturarTamanoImagen(evento.currentTarget)
    setOpcionActivaId(idOpcion)
  }

  /*
   * Entradas: ninguna.
   * Salidas: reinicia las marcas de retorno y cambia el estado para ejecutar las animaciones de regreso.
   * Restricciones: debe existir una opción activa cuya interfaz permita volver al menú.
   * Objetivo: hacer desaparecer la interfaz y mover la imagen a la tarjeta.
   */
  function iniciarRetornoAlMenu() {
    partesRetornoListasRef.current = { desaparecerInterfaz: false, moverImagen: false }
    setEstadoTransicion('regresando')
  }

  /*
   * Entradas: ninguna.
   * Salidas: retira al jugador de salas y partidas en el servidor y regresa al menú.
   * Restricciones: debe haber una opción activa.
   * Objetivo: volver al menú desde la barra superior sin dejar cupos ni serpientes huérfanas.
   */
  async function volverAlMenuSaliendoDePartidas() {
    setModalAbandonoAbierto(false)
    await PartidaApi.salirDePartidas()
    iniciarRetornoAlMenu()
  }

  /*
   * Entradas: ninguna.
   * Salidas: pide confirmación si hay una partida en juego; si no, vuelve al menú directamente.
   * Restricciones: debe haber una opción activa y ninguna transición en curso.
   * Objetivo: atender el botón Menú de la barra superior (RF-24).
   */
  function solicitarVolverAlMenu() {
    if (partidaEnJuego) {
      Utilidades.quitarFocoActivo()
      setModalAbandonoAbierto(true)
      return
    }
    volverAlMenuSaliendoDePartidas()
  }

  const manejarReconexion = useEffectEvent(async () => {
    const respuesta = await NicknameApi.reservarNickname(nickname)
    if (!respuesta.valido || !respuesta.reservado) {
      notificar('Tu nickname fue tomado mientras estabas desconectado. Ingresa de nuevo.', 'error')
      onSalir()
      return
    }
    if (opcionActivaId && opcionActivaId !== '03' && estadoTransicion === 'inactiva') {
      notificar('Se perdió la conexión y saliste de la partida.', 'warning')
      iniciarRetornoAlMenu()
    }
  })

  useEffect(() => {
    if (versionConexion === versionIngresoRef.current) return
    versionIngresoRef.current = versionConexion
    manejarReconexion()
  }, [versionConexion])

  const abrirRankingDesdePartida = useCallback(async () => {
    await PartidaApi.salirDePartidas()
    opcionPendienteRef.current = '03'
    partesRetornoListasRef.current = { desaparecerInterfaz: false, moverImagen: false }
    setEstadoTransicion('regresando')
  }, [])

  const valorNavegacion = useMemo(() => ({
    establecerPartidaEnJuego: setPartidaEnJuego,
    abrirRanking: abrirRankingDesdePartida,
  }), [abrirRankingDesdePartida])

  return (
    <Layout
      nickname={nickname}
      onSalir={onSalir}
      onVolverMenu={opcionActivaId && estadoTransicion === 'inactiva' ? solicitarVolverAlMenu : null}
    >
      <NavegacionContext.Provider value={valorNavegacion}>
      <ContenidoAnimado
        component="section"
        className="contenido-menu"
        initial={{ scale: 0.78, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.78, opacity: 0 }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      >
        <LayoutGroup id="opciones-menu">
          <Box className="escenario-menu" ref={escenarioRef}>
            <Box className={`opciones-menu ${opcionActivaId ? 'menu-con-opcion' : ''}`}>
              {opcionesMenu.map((opcion) => (
                <BotonMenu
                  className={`boton-juego tarjeta-menu ${opcionActivaId === opcion.numero ? 'tarjeta-seleccionada' : ''}`}
                  key={opcion.numero}
                  type="button"
                  disableRipple
                  animate={{
                    opacity: opcionActivaId && opcionActivaId !== opcion.numero ? 0 : 1,
                    backgroundColor: opcionActivaId === opcion.numero ? '#00000000' : '#0f1210e0',
                    borderColor: opcionActivaId === opcion.numero ? '#00000000' : '#becdc21f',
                  }}
                  onClick={(evento) => abrirOpcionConTransicion(evento, opcion.numero)}
                  whileHover={opcionActivaId ? undefined : { backgroundColor: '#161d18' }}
                  transition={{
                    opacity: { duration: 0.2 },
                    backgroundColor: { duration: 0.18 },
                    borderColor: { duration: 0.18 },
                  }}
                >
                  {opcionActivaId === opcion.numero && estadoTransicion !== 'regresando' ? (
                    <Box className="imagen-menu imagen-menu-reserva" aria-hidden="true" />
                  ) : (
                    <ImagenOpcionAnimada
                      layoutId={`imagen-menu-${opcion.numero}`}
                      className="imagen-menu"
                      aria-hidden="true"
                      transition={{ layout: { duration: estadoTransicion === 'regresando' ? 0.35 : 0.48, ease: [0.22, 1, 0.36, 1] } }}
                      onLayoutAnimationComplete={() => {
                        if (opcionActivaId !== opcion.numero) return
                        if (estadoTransicion === 'regresando') {
                          marcarImagenLista()
                        }
                      }}
                    >
                      <Box component="img" className="imagen-opcion-menu" src={opcion.imagen} alt="" draggable={false} />
                    </ImagenOpcionAnimada>
                  )}
                  <Box className="contenido-tarjeta-menu">
                    <Typography component="h2">{opcion.titulo}</Typography>
                    <Typography component="p">{opcion.descripcion}</Typography>
                    <LaunchIcon />
                  </Box>
                </BotonMenu>
              ))}
            </Box>

            {opcionActivaId && (
              <Box className="vista-opcion-menu" key={`vista-${opcionActivaId}`}>
                {estadoTransicion !== 'regresando' && (
                  <Box className="ancla-imagen-menu" aria-hidden="true">
                    <ImagenOpcionAnimada
                      layoutId={`imagen-menu-${opcionActivaId}`}
                      className="imagen-menu imagen-menu-destino"
                      transition={{ layout: { duration: estadoTransicion === 'regresando' ? 0.35 : 0.48, ease: [0.22, 1, 0.36, 1] } }}
                      style={tamanoImagenOrigen ? {
                        width: `${tamanoImagenOrigen.ancho}px`,
                        height: `${tamanoImagenOrigen.alto}px`,
                      } : undefined}
                    >
                      <Box
                        component="img"
                        className="imagen-opcion-menu"
                        src={opcionesMenu.find((opcion) => opcion.numero === opcionActivaId).imagen}
                        alt=""
                        draggable={false}
                      />
                    </ImagenOpcionAnimada>
                  </Box>
                )}
                <InterfazOpcionAnimada
                  className="interfaz-opcion-menu"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: estadoTransicion === 'inactiva' ? 1 : 0 }}
                  transition={{ duration: estadoTransicion === 'regresando' ? 0.18 : 0.3 }}
                  onAnimationComplete={() => {
                    if (estadoTransicion === 'regresando') {
                      marcarInterfazLista()
                    }
                  }}
                >
                  {opcionActivaId === '01' ? (
                    <CrearPartida nickname={nickname} onVolver={iniciarRetornoAlMenu} />
                  ) : opcionActivaId === '02' ? (
                    <UnirsePartida nickname={nickname} onVolver={iniciarRetornoAlMenu} />
                  ) : (
                    <Ranking onVolver={iniciarRetornoAlMenu} />
                  )}
                </InterfazOpcionAnimada>
              </Box>
            )}
          </Box>
        </LayoutGroup>
      </ContenidoAnimado>
      </NavegacionContext.Provider>

      <Modal
        abierto={modalAbandonoAbierto}
        titulo="¿Abandonar la partida?"
        mensaje="Tu serpiente saldrá del tablero y la partida seguirá sin ti."
        onCerrar={() => setModalAbandonoAbierto(false)}
      >
        <Button className="boton-juego" variant="text" onClick={() => setModalAbandonoAbierto(false)}>
          Seguir jugando
        </Button>
        <Button className="boton-juego" variant="contained" onClick={volverAlMenuSaliendoDePartidas}>
          Abandonar
        </Button>
      </Modal>
    </Layout>
  )
}

export default MenuPrincipal
