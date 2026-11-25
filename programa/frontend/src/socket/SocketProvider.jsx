import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import SocketClient from './SocketClient.js'

// SocketContext actúa como el canal de comunicación global que permite distribuir el estado de la
// conexión a cualquier pantalla de la aplicación
const SocketContext = createContext()

/*
 * Entradas: componentes de React que necesitan consultar la conexion del servidor.
 * Salidas: proveedor con el estado actualizado de la conexion Socket.IO.
 * Restricciones: debe existir una instancia de SocketClient.
 * Objetivo: ser el encargado de vigilar la conexión a internet/servidor de toda la aplicación y
 *           avisarle a todas las pantallas (pages) si están conectados o no.
 */
export function SocketProvider({ children }) {
  const [conectado, setConectado] = useState(SocketClient.estaConectado())

  useEffect(() => {
    function onConectar() {
      setConectado(true)
    }

    function onDesconectar() {
      setConectado(false)
    }

    function onErrorConexion() {
      setConectado(false)
    }

    SocketClient.encenderListeners({
      onConectar,
      onDesconectar,
      onErrorConexion
    })

    // Verifica manualmente si el socket ya estableció conexión antes de que React montara el useEffect
    // y registrara los escuchadores de eventos, evitando que la interfaz quede desfasada mostrando un estado desconectado.
    if (SocketClient.estaConectado()) {
      onConectar()
    }

    // Los listeners se retiran (no desconecta el socket) al salir de la aplicación o recargar la página. Cambiar entre pantallas no los retira.
    return () => SocketClient.apagarListeners()
  }, [])

  // useMemo evita renderizados innecesarios en todos los componentes consumidores del contexto
  // al mantener la misma referencia del objeto mientras el estado de conexión no varíe.
  const valorContexto = useMemo(() => ({ conectado }), [conectado])

  return (
    // .Provider es un componente especial que React crea automáticamente dentro de SocketContext.
    // Sirve para inyectar y transmitir el dato (value={valorContexto}) a todos los componentes que estén dentro de él ({children}).
    <SocketContext.Provider value={valorContexto}>
      {children}
    </SocketContext.Provider>
  )
}

/*
 * Entradas: ninguna. Se obtiene del contexto establecido por SocketProvider.
 * Salidas: objeto con el estado conectado del socket.
 * Restricciones: solo se puede llamar desde un componente descendiente de SocketProvider.
 * Objetivo: permitir que las paginas consulten el estado de la conexion sin registrar sus propios escuchadores.
 */
export function useSocket() {
  const contextoSocket = useContext(SocketContext)
  if (!contextoSocket) {
    throw new Error('useSocket debe utilizarse dentro de SocketProvider.')
  }
  return contextoSocket
}
