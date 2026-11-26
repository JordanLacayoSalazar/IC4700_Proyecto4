import { useEffect, useMemo, useState } from 'react'
import SocketClient from './SocketClient.js'
import SocketContext from './SocketContext.js'

// SocketContext actúa como el canal de comunicación global que permite distribuir el estado de la
// conexión a cualquier pantalla de la aplicación

/*
 * Entradas: componentes de React que necesitan consultar la conexion del servidor.
 * Salidas: proveedor con el estado actualizado de la conexion Socket.IO.
 * Restricciones: debe existir una instancia de SocketClient.
 * Objetivo: ser el encargado de vigilar la conexión a internet/servidor de toda la aplicación y
 *           avisarle a todas las pantallas (pages) si están conectados o no.
 */
export function SocketProvider({ children }) {
  const [conectado, setConectado] = useState(SocketClient.estaConectado())
  const [versionConexion, setVersionConexion] = useState(0)

  useEffect(() => {
    function onConectar() {
      setConectado(true)
      setVersionConexion((versionActual) => versionActual + 1)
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
  const valorContexto = useMemo(() => ({ conectado, versionConexion }), [conectado, versionConexion])

  return (
    // .Provider es un componente especial que React crea automáticamente dentro de SocketContext.
    // Sirve para inyectar y transmitir el dato (value={valorContexto}) a todos los componentes que estén dentro de él ({children}).
    <SocketContext.Provider value={valorContexto}>
      {children}
    </SocketContext.Provider>
  )
}
