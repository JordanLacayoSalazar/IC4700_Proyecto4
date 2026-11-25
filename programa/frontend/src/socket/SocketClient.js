import { io } from 'socket.io-client'

const direccionServidor = import.meta.env.VITE_URL_SERVIDOR || 'http://localhost:3000'

export default class SocketClient {
    static socket = io(direccionServidor, {
        // Evita abrir la conexión al cargar la página. Debe conectarse manualmente cuando se realice alguna operación (ej: validar nicknames).
        autoConnect: false
    })

    static escuchadoresConexion = null

    /*
     * Entradas: ninguna.
     * Salidas: inicia la conexión compartida con el backend si aún no está conectada.
     * Restricciones: requiere que el socket apunte al servidor correcto.
     * Objetivo: encender el socket para poder enviar solicitudes y crear eventos.
     */
    static conectar() {
        if (!this.socket.connected) {
            this.socket.connect()
        }
    }

    /*
     * Entradas: ninguna.
     * Salidas: true si el cliente Socket.IO está conectado o false si no lo está.
     * Restricciones: consulta el estado actual del socket.
     * Objetivo: permitir que la interfaz muestre el estado de conexión del socket.
     */
    static estaConectado() {
        return this.socket.connected
    }

    /*
     * Entradas: nombre del evento Socket.IO y función que procesará sus datos.
     * Salidas: registra la función para escuchar ese evento.
     * Restricciones: evento debe ser un texto y listener debe ser una función.
     * Objetivo: centralizar en SocketClient el registro de eventos recibidos del backend.
     */
    static escucharEvento(evento, listener) {
        this.socket.on(evento, listener)
    }

    /*
     * Entradas: nombre del evento Socket.IO y función previamente registrada.
     * Salidas: retira únicamente esa función de escucha.
     * Restricciones: listener debe ser la misma referencia entregada a escucharEvento.
     * Objetivo: detener una suscripción concreta sin afectar otros listeners del evento.
     */
    static apagarEscuchaEvento(evento, listener) {
        this.socket.off(evento, listener)
    }

    /*
     * Entradas: nombre del evento y, opcionalmente, datos para el servidor.
     * Salidas: true si el evento se emitió; false si no existe conexión.
     * Restricciones: el socket debe estar conectado para enviar el evento.
     * Objetivo: enviar notificaciones que no necesitan acuse de recibo.
     */
    static emitirSinRespuesta(evento, datos) {
        if (!this.socket.connected) return false

        if (datos === undefined) {
            this.socket.emit(evento)
        } else {
            this.socket.emit(evento, datos)
        }
        return true
    }

    /*
     * Entradas: objeto con funciones onConectar, onDesconectar y onErrorConexion.
     * Salidas: registra los escuchadores de conexión para informar cambios a la interfaz.
     * Restricciones: las funciones recibidas deben manejar los eventos de conexión.
     * Objetivo: empezar la escucha de eventos de Socket.IO
     */
    static encenderListeners(escuchadores) {
        this.apagarListeners() // Limpia cualquier escucha anterior antes de registrar las nuevas
        this.escuchadoresConexion = escuchadores

        this.socket.on('connect', escuchadores.onConectar)
        this.socket.on('disconnect', escuchadores.onDesconectar)
        this.socket.on('connect_error', escuchadores.onErrorConexion)
    }

    /*
     * Entradas: ninguna.
     * Salidas: elimina los escuchadores de conexión registrados, si existen.
     * Restricciones: solo retira los escuchadores registrados por encenderListeners.
     * Objetivo: permitir que, cuando se salga de la aplicación web o se recargue la página, se retiren los listeners.
     */
    static apagarListeners() {
        if (!this.escuchadoresConexion) return // Si no existen escuchas anteriores, no hace nada

        this.socket.off('connect', this.escuchadoresConexion.onConectar)
        this.socket.off('disconnect', this.escuchadoresConexion.onDesconectar)
        this.socket.off('connect_error', this.escuchadoresConexion.onErrorConexion)
        this.escuchadoresConexion = null
    }

    /*
     * Entradas: nombre del evento, datos opcionales y mensajes específicos de error opcionales para la solicitud.
     * Salidas: promesa con el acuse de Socket.IO o un objeto con propiedades y mensaje de error.
     * Restricciones: el servidor debe responder antes de 5 segundos y el socket debe estar conectado para
     *                obtener una respuesta satisfactoria.
     * Objetivo: centralizar las operaciones de transporte y los errores de conexión del socket compartido.
     */
    static async emitirConRespuesta(evento, datos, respuestaEspecificaError) {
        const respuestaGeneralError = { valido: false }

        if (!this.socket.connected) {
            return {
                ...respuestaGeneralError,
                ...(respuestaEspecificaError.propiedades || {}),
                mensaje: respuestaEspecificaError.sinConexion || 'No hay conexión con el servidor.',
            }
        }

        // Envía el evento y espera hasta 5 segundos por la respuesta del servidor.
        // Socket.IO crea internamente una función de acuse de recibo y la envía junto con el evento al backend.
        try {
            if (datos === undefined) {
                return await this.socket.timeout(5000).emitWithAck(evento)
            }
            return await this.socket.timeout(5000).emitWithAck(evento, datos)

        } catch {
            // Si pasan los 5 segundos sin respuesta, entra aquí.
            return {
                ...respuestaGeneralError,
                ...(respuestaEspecificaError.propiedades || {}),
                mensaje: respuestaEspecificaError.sinRespuesta || 'El servidor no respondió. Inténtalo de nuevo.',
            }
        }
    }
}
