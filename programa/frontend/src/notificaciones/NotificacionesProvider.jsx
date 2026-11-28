import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Alert, Box, CircularProgress } from '@mui/material'
import { AnimatePresence, motion } from 'motion/react'
import useSocket from '../socket/useSocket.js'
import NotificacionesContext from './NotificacionesContext.js'
import './Notificaciones.css'

const DURACION_AVISO_MS = 3500
const MAXIMO_AVISOS = 4
const AvisoAnimado = motion.create(Box)

/*
 * Entradas: componentes de React que necesitan mostrar avisos.
 * Salidas: proveedor con notificar(), la pila de avisos en una esquina y el mensaje "Reconectando...".
 * Restricciones: debe estar dentro de SocketProvider.
 * Objetivo: mostrar avisos cortos de choques, cancelaciones, errores y conexión (RF-30).
 */
export function NotificacionesProvider({ children }) {
  const [avisos, setAvisos] = useState([])
  const contadorAvisosRef = useRef(0)
  const versionAnteriorRef = useRef(0)
  const { conectado, versionConexion } = useSocket()

  const cerrarAviso = useCallback((id) => {
    setAvisos((avisosActuales) => avisosActuales.filter((aviso) => aviso.id !== id))
  }, [])

  const notificar = useCallback((mensaje, severidad = 'info') => {
    contadorAvisosRef.current += 1
    const id = contadorAvisosRef.current
    setAvisos((avisosActuales) => [...avisosActuales.slice(-(MAXIMO_AVISOS - 1)), { id, mensaje, severidad }])
    window.setTimeout(() => cerrarAviso(id), DURACION_AVISO_MS)
  }, [cerrarAviso])

  useEffect(() => {
    if (versionAnteriorRef.current > 0 && versionConexion > versionAnteriorRef.current) {
      notificar('Conexión restablecida.', 'success')
    }
    versionAnteriorRef.current = versionConexion
  }, [versionConexion, notificar])

  const valorContexto = useMemo(() => ({ notificar }), [notificar])
  const reconectando = !conectado && versionConexion > 0

  return (
    <NotificacionesContext.Provider value={valorContexto}>
      {children}
      {reconectando && (
        <Box className="aviso-reconectando" role="status" aria-live="assertive">
          <CircularProgress size={14} />
          Reconectando...
        </Box>
      )}
      <Box className="pila-avisos" aria-live="polite">
        <AnimatePresence initial={false}>
          {avisos.map((aviso) => (
            <AvisoAnimado
              key={aviso.id}
              layout
              initial={{ opacity: 0, x: 40 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 40 }}
              transition={{ duration: 0.2 }}
            >
              <Alert
                className="aviso-notificacion"
                severity={aviso.severidad}
                variant="outlined"
                onClose={() => cerrarAviso(aviso.id)}
              >
                {aviso.mensaje}
              </Alert>
            </AvisoAnimado>
          ))}
        </AnimatePresence>
      </Box>
    </NotificacionesContext.Provider>
  )
}
