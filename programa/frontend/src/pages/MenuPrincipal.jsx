import { useState } from 'react'
import { Box, Button, Typography } from '@mui/material'
import LogoutIcon from '@mui/icons-material/Logout'
import LaunchIcon from '@mui/icons-material/Launch'
import { motion } from 'motion/react'
import NicknameApi from '../api/NicknameApi.js'
import snakeIcon from '../assets/snake_icon.png'
import Modal from '../components/Modal.jsx'
import './styles/MenuPrincipal.css'

const BotonMenu = motion.create(Button)
const BotonSalir = motion.create(Button)
const PantallaAnimada = motion.create(Box)
const BarraAnimada = motion.create(Box)
const ContenidoAnimado = motion.create(Box)

const opcionesMenu = [
  { numero: '01', titulo: 'Crear partida', descripcion: 'Configura una nueva partida.' },
  { numero: '02', titulo: 'Unirse a una partida', descripcion: 'Encuentra una sala disponible.' },
  { numero: '03', titulo: 'Ver ranking', descripcion: 'Consulta los resultados históricos.' },
]

/*
 * Entradas: nickname reservado y función onSalir para regresar a la pantalla de ingreso.
 * Salidas: pantalla del menú principal con opciones de juego y modal de confirmación de salida.
 * Restricciones: nickname debe ser el reservado por la conexión actual.
 * Objetivo: presentar las opciones principales del juego y permitir salir liberando el nickname con confirmación.
 */
function MenuPrincipal({ nickname, onSalir }) {
  const [modalSalidaAbierto, setModalSalidaAbierto] = useState(false)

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
        <Typography component="h1" className="titulo-barra-menu">Menu Principal</Typography>
        <BotonSalir
          className="boton-salir"
          variant="outlined"
          startIcon={<LogoutIcon />}
          onClick={() => setModalSalidaAbierto(true)}
          whileHover={{
            y: -3,
            backgroundColor: '#0ed145',
            borderColor: '#4bfa839e',
            color: '#061009',
            boxShadow: '0 10px 18px -8px #0ed145cc',
          }}
          transition={{
            y: { type: 'spring', stiffness: 420, damping: 22 },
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
        <Box className="opciones-menu">
          {opcionesMenu.map((opcion) => (
            <BotonMenu
              className="tarjeta-menu"
              key={opcion.numero}
              type="button"
              disableRipple
              whileHover={{ y: -4, backgroundColor: '#161d18' }}
              transition={{ y: { type: 'spring', stiffness: 420, damping: 22 }, backgroundColor: { duration: 0.2 } }}
            >
              <Box className="imagen-menu" aria-hidden="true">
                <Typography component="span" className="numero-menu">{opcion.numero}</Typography>
              </Box>
              <Typography component="h2">{opcion.titulo}</Typography>
              <Typography component="p">{opcion.descripcion}</Typography>
              <LaunchIcon />
            </BotonMenu>
          ))}
        </Box>
      </ContenidoAnimado>

      <Modal
        abierto={modalSalidaAbierto}
        titulo="¿Salir del menú?"
        mensaje="Al salir liberarás tu nickname único. Si otra persona lo reserva, tendrás que elegir uno diferente al volver."
        onCerrar={() => setModalSalidaAbierto(false)}
      >
        <BotonSalir
          variant="text"
          onClick={() => setModalSalidaAbierto(false)}
          whileHover={{ y: -2 }}
          transition={{ y: { type: 'spring', stiffness: 420, damping: 22 } }}
        >
          Cancelar
        </BotonSalir>
        <BotonSalir
          variant="contained"
          onClick={() => {
            setModalSalidaAbierto(false)
            NicknameApi.liberarNickname().finally(onSalir)
          }}
          whileHover={{ y: -2, backgroundColor: '#0ed145', color: '#061009' }}
          transition={{
            y: { type: 'spring', stiffness: 420, damping: 22 },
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
