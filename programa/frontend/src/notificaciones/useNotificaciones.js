import { useContext } from 'react'
import NotificacionesContext from './NotificacionesContext.js'

/*
 * Entradas: ninguna. Se obtiene del contexto establecido por NotificacionesProvider.
 * Salidas: objeto con la función notificar(mensaje, severidad).
 * Restricciones: solo se puede llamar desde un descendiente de NotificacionesProvider.
 * Objetivo: permitir que cualquier pantalla muestre avisos cortos.
 */
export default function useNotificaciones() {
  const contexto = useContext(NotificacionesContext)
  if (!contexto) {
    throw new Error('useNotificaciones debe utilizarse dentro de NotificacionesProvider.')
  }
  return contexto
}
