// Define el contexto de React encargado de distribuir la conexión de Socket.IO a cualquier vista o componente.

import { createContext } from 'react'
// Se inicializa en null porque luego guardará la conexión del socket
// cuando el Provider envuelva la aplicación y establezca la conexión.
const SocketContext = createContext(null)
export default SocketContext
