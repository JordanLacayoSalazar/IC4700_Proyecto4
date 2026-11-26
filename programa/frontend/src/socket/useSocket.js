import { useContext } from 'react'
import SocketContext from './SocketContext.js'

/*
 * Entradas: ninguna. Se obtiene del contexto establecido por SocketProvider.
 * Salidas: estado de conexión y número de conexión actual.
 * Restricciones: solo se puede llamar desde un componente descendiente de SocketProvider.
 * Objetivo: permitir que las páginas consulten el estado del socket sin registrar sus propios escuchadores.
 */
export default function useSocket() {
  const contextoSocket = useContext(SocketContext)
  if (!contextoSocket) {
    throw new Error('useSocket debe utilizarse dentro de SocketProvider.')
  }
  return contextoSocket
}
