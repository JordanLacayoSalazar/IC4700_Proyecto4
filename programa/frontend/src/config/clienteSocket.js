import { io } from 'socket.io-client'

const direccionServidor = import.meta.env.VITE_URL_SERVIDOR || 'http://localhost:3000'

export const socket = io(direccionServidor, {
    // Evita abrir la conexión al cargar la página. Debe conectarse manualmente cuando se realice alguna operación (ej: validar nicknames).
    autoConnect: false
})
