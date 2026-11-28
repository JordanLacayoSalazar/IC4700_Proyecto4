import { useState } from 'react'
import { AnimatePresence } from 'motion/react'
import { Box } from '@mui/material'
import IngresoNickname from './pages/IngresoNickname.jsx'
import MenuPrincipal from './pages/MenuPrincipal.jsx'
import { NotificacionesProvider } from './notificaciones/NotificacionesProvider.jsx'
import { SocketProvider } from './socket/SocketProvider.jsx'

/*
 * Entradas: ninguna.
 * Salidas: JSX de la pantalla activa de la aplicación.
 * Restricciones: ninguna.
 * Objetivo: coordina la navegación principal, controla qué interfaces se muestran y las transiciones entre pantallas.
 */
function App() {
  const [nicknameActivo, setNicknameActivo] = useState('')

  return (
    <SocketProvider>
      <NotificacionesProvider>
      <Box className="app-shell">
        <Box
          className={`fondo-compartido fondo-cuadriculado ${nicknameActivo ? 'fondo-menu-suave' : ''}`}
          aria-hidden="true"
        />
        <AnimatePresence mode="wait" initial={false}>
          {nicknameActivo
            ? <MenuPrincipal key="menu" nickname={nicknameActivo} onSalir={() => setNicknameActivo('')} />
            : <IngresoNickname key="ingreso" onIngresar={setNicknameActivo} />}
        </AnimatePresence>
      </Box>
      </NotificacionesProvider>
    </SocketProvider>
  )
}

export default App
