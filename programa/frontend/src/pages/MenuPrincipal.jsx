import { useRef, useState } from 'react'
import { Box, Button, Typography } from '@mui/material'
import LogoutIcon from '@mui/icons-material/Logout'
import LaunchIcon from '@mui/icons-material/Launch'
import { LayoutGroup, motion } from 'motion/react'
import NicknameApi from '../api/NicknameApi.js'
import snakeIcon from '../assets/snake_icon.png'
import crearPartidaImagen from '../assets/crear_partida.png'
import unirsePartidaImagen from '../assets/unirse_partida.png'
import verRankingImagen from '../assets/ver_ranking.png'
import Modal from '../components/Modal.jsx'
import Utilidades from '../utils/Utilidades.js'
import CrearPartida from './CrearPartida.jsx'
import UnirsePartida from './UnirsePartida.jsx'
import './styles/MenuPrincipal.css'

const BotonMenu = motion.create(Button)
const BotonSalir = motion.create(Button)
const PantallaAnimada = motion.create(Box)
const BarraAnimada = motion.create(Box)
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
  const [modalSalidaAbierto, setModalSalidaAbierto] = useState(false)
  const [opcionActivaId, setOpcionActivaId] = useState(null)
  const [tamanoImagenOrigen, setTamanoImagenOrigen] = useState(null)
  const [estadoTransicion, setEstadoTransicion] = useState('inactiva') // 'inactiva' | 'regresando'

  const partesRetornoListasRef = useRef({
    desaparecerInterfaz: false, // Ej: una interfaz es CrearPartida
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
    if (desaparecerInterfaz && moverImagen) {
      limpiarEstadoTransicion()
    }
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

  return (
    <PantallaAnimada component="main" className="pagina-menu" initial={false} animate={{ opacity: 1 }} exit={{ opacity: 1 }}>
      <BarraAnimada
        component="header"
        className="barra-menu"
        initial={{ y: -36, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: -36, opacity: 0 }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      >
        <Box className="usuario-menu">
          <Box component="img" className="icono-jugador-menu" src={snakeIcon} alt="" />
          <Typography component="span">{nickname}</Typography>
        </Box>
        <Typography component="h1" className="titulo-barra-menu">Multijugador Snake</Typography>
        <BotonSalir
          className="boton-juego boton-salir"
          variant="outlined"
          startIcon={<LogoutIcon />}
          onClick={() => {
            Utilidades.quitarFocoActivo()
            setModalSalidaAbierto(true)
          }}
          whileHover={{
            backgroundColor: '#0ed145',
            borderColor: '#4bfa839e',
            color: '#061009',
            boxShadow: '0 10px 18px -8px #0ed145cc',
          }}
          transition={{
            backgroundColor: { duration: 0.1 },
            borderColor: { duration: 0.1 },
            color: { duration: 0.1 },
            boxShadow: { duration: 0.25 },
          }}
        >
          Salir
        </BotonSalir>
      </BarraAnimada>

      <ContenidoAnimado
        component="section"
        className="contenido-menu"
        initial={{ scale: 0.78, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.78, opacity: 0 }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      >
        <LayoutGroup id="opciones-menu">
          <Box className="escenario-menu">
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
                    <Box className="opcion-no-disponible">
                      <Button className="boton-juego volver-opcion" onClick={iniciarRetornoAlMenu}>
                        Volver al menú
                      </Button>
                      <Typography component="h2">{opcionesMenu.find((opcion) => opcion.numero === opcionActivaId).titulo}</Typography>
                      <Typography component="p">Esta opción todavía no está implementada.</Typography>
                    </Box>
                  )}
                </InterfazOpcionAnimada>
              </Box>
            )}
          </Box>
        </LayoutGroup>
      </ContenidoAnimado>

      <Modal
        abierto={modalSalidaAbierto}
        titulo="¿Salir del menú?"
        mensaje="Al salir liberarás tu nickname único. Si otra persona lo reserva, tendrás que elegir uno diferente al volver."
        onCerrar={() => setModalSalidaAbierto(false)}
      >
        <BotonSalir
          className="boton-juego"
          variant="text"
          onClick={() => setModalSalidaAbierto(false)}
        >
          Cancelar
        </BotonSalir>
        <BotonSalir
          className="boton-juego"
          variant="contained"
          onClick={() => {
            setModalSalidaAbierto(false)
            NicknameApi.liberarNickname().finally(onSalir)
          }}
          whileHover={{ backgroundColor: '#0ed145', color: '#061009' }}
          transition={{
            backgroundColor: { duration: 0.1 },
            color: { duration: 0.1 },
          }}
        >
          Salir
        </BotonSalir>
      </Modal>
    </PantallaAnimada>
  )
}

export default MenuPrincipal
