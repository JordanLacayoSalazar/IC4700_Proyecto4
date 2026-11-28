import { useState } from 'react'
import { Box, Button, Typography } from '@mui/material'
import HomeIcon from '@mui/icons-material/Home'
import LogoutIcon from '@mui/icons-material/Logout'
import { motion } from 'motion/react'
import NicknameApi from '../api/NicknameApi.js'
import snakeIcon from '../assets/snake_icon.png'
import Modal from './Modal.jsx'
import Utilidades from '../utils/Utilidades.js'
import './styles/Layout.css'

const PantallaAnimada = motion.create(Box)
const BarraAnimada = motion.create(Box)
const BotonBarra = motion.create(Button)

const animacionBotonBarra = {
  whileHover: {
    backgroundColor: '#0ed145',
    borderColor: '#4bfa839e',
    color: '#061009',
    boxShadow: '0 10px 18px -8px #0ed145cc',
  },
  transition: {
    backgroundColor: { duration: 0.1 },
    borderColor: { duration: 0.1 },
    color: { duration: 0.1 },
    boxShadow: { duration: 0.25 },
  },
}

/*
 * Entradas: nickname reservado, onSalir tras liberar el nickname, onVolverMenu (null si ya se está en el menú) y contenido.
 * Salidas: página con barra superior (nickname, título, botón Menú y botón Salir) y el contenido debajo.
 * Restricciones: nickname debe ser el reservado por la conexión actual.
 * Objetivo: dar a todas las pantallas el mismo estilo y una barra para volver al menú (RF-24).
 */
function Layout({ nickname, onSalir, onVolverMenu, children }) {
  const [modalSalidaAbierto, setModalSalidaAbierto] = useState(false)

  return (
    <PantallaAnimada component="main" className="layout-app" initial={false} animate={{ opacity: 1 }} exit={{ opacity: 1 }}>
      <BarraAnimada
        component="header"
        className="barra-superior"
        initial={{ y: -36, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: -36, opacity: 0 }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      >
        <Box className="usuario-barra">
          <Box component="img" className="icono-jugador-barra" src={snakeIcon} alt="" />
          <Typography component="span">{nickname}</Typography>
        </Box>
        <Typography component="h1" className="titulo-barra">Multijugador Snake</Typography>
        <Box className="acciones-barra">
          {onVolverMenu && (
            <BotonBarra
              className="boton-juego boton-barra"
              variant="outlined"
              startIcon={<HomeIcon />}
              onClick={onVolverMenu}
              {...animacionBotonBarra}
            >
              <span className="texto-boton-barra">Menú</span>
            </BotonBarra>
          )}
          <BotonBarra
            className="boton-juego boton-barra"
            variant="outlined"
            startIcon={<LogoutIcon />}
            onClick={() => {
              Utilidades.quitarFocoActivo()
              setModalSalidaAbierto(true)
            }}
            {...animacionBotonBarra}
          >
            <span className="texto-boton-barra">Salir</span>
          </BotonBarra>
        </Box>
      </BarraAnimada>

      {children}

      <Modal
        abierto={modalSalidaAbierto}
        titulo="¿Salir del juego?"
        mensaje="Al salir liberarás tu nickname único y abandonarás cualquier partida en curso. Si otra persona lo reserva, tendrás que elegir uno diferente al volver."
        onCerrar={() => setModalSalidaAbierto(false)}
      >
        <Button className="boton-juego" variant="text" onClick={() => setModalSalidaAbierto(false)}>
          Cancelar
        </Button>
        <Button
          className="boton-juego"
          variant="contained"
          onClick={() => {
            setModalSalidaAbierto(false)
            NicknameApi.liberarNickname().finally(onSalir)
          }}
        >
          Salir
        </Button>
      </Modal>
    </PantallaAnimada>
  )
}

export default Layout
