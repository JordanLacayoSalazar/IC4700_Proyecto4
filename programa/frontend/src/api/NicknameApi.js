import { socket } from '../config/clienteSocket.js'

export default class NicknameApi {
    static escuchadoresConexion = null

    /*
     * Entradas: ninguna.
     * Salidas: inicia la conexión compartida con el backend si aún no está conectada.
     * Restricciones: requiere que el socket de conexionSocket.js apunte al servidor correcto.
     * Objetivo: mantener la conexión fuera de los componentes de interfaz.
     */
    static conectar() {
        if (!socket.connected) {
            socket.connect()
        }
    }

    /*
     * Entradas: ninguna.
     * Salidas: true si el cliente Socket.IO está conectado; false si no lo está.
     * Restricciones: consulta el estado actual del socket compartido.
     * Objetivo: permitir que la interfaz muestre el estado de conexión sin acceder al socket.
     */
    static estaConectado() {
        return socket.connected
    }

    /*
     * Entradas: objeto con funciones onConectar, onDesconectar y onError.
     * Salidas: registra los escuchadores de conexión para informar cambios a la interfaz.
     * Restricciones: las funciones recibidas deben manejar los eventos de conexión.
     * Objetivo: exponer el estado del socket mediante el API y no desde el componente.
     */
    static encenderListeners(escuchadores) {
        this.apagarListeners() // Limpia cualquier escucha anterior antes de registrar las nuevas
        this.escuchadoresConexion = escuchadores

        socket.on('connect', escuchadores.onConectar)
        socket.on('disconnect', escuchadores.onDesconectar)
        socket.on('connect_error', escuchadores.onError)
    }

    /*
     * Entradas: ninguna.
     * Salidas: elimina los escuchadores de conexión registrados, si existen.
     * Restricciones: solo retira los escuchadores registrados por encenderListeners.
     * Objetivo: permitir que la interfaz cierre su suscripción al dejar de mostrarse.
     */
    static apagarListeners() {
        if (!this.escuchadoresConexion) return // Si no existen escuchas anteriores, no hace nada

        socket.off('connect', this.escuchadoresConexion.onConectar)
        socket.off('disconnect', this.escuchadoresConexion.onDesconectar)
        socket.off('connect_error', this.escuchadoresConexion.onError)
        this.escuchadoresConexion = null
    }

    /*
     * Entradas: nickname que se desea consultar.
     * Salidas: promesa con el resultado del controlador del backend.
     * Restricciones: necesita una conexión activa y un servidor que atienda nickname:verificar.
     * Objetivo: consultar disponibilidad usando el API del frontend.
     */
    static verificarDisponibilidad(nickname) {
        return this.emitirConRespuesta('nickname:verificar', nickname)
    }

    /*
     * Entradas: nickname que se desea reservar.
     * Salidas: promesa con la confirmación de reserva del servicio.
     * Restricciones: necesita una conexión activa y un servidor que atienda nickname:reservar.
     * Objetivo: reservar el nickname usando el API del frontend.
     */
    static reservarNickname(nickname) {
        return this.emitirConRespuesta('nickname:reservar', nickname)
    }

    /*
     * Entradas: ninguna; el servidor identifica el nickname por el socket actual.
     * Salidas: promesa con el resultado de liberar la reserva.
     * Restricciones: requiere una conexión activa y que el controlador escuche nickname:liberar.
     * Objetivo: liberar el nickname al salir del menú sin desconectar el socket.
     */
    static liberarNickname() {
        return this.emitirConRespuesta('nickname:liberar', null)
    }

    /*
     * Entradas: nombre del evento Socket.IO y nickname que se envía al controlador.
     * Salidas: promesa que se resuelve con la respuesta o con un mensaje de error de conexión.
     * Restricciones: el evento debe aceptar un nickname y responder mediante el acuse Socket.IO.
     * Objetivo: centralizar los envíos de eventos del API al controlador.
     */
    static async emitirConRespuesta(evento, nickname) {
        function crearRespuestaError(mensaje) {
            return {
                valido: false,
                disponible: false,
                reservado: false,
                mensaje,
            }
        }

        if (!socket.connected) {
            return crearRespuestaError('No hay conexión con el servidor.')
        }

        try {
            // Envía el evento y espera hasta 5 segundos por la respuesta del servidor.
            // Socket.IO crea internamente una función de acuse de recibo y la envía junto con el evento al backend.
            return await socket.timeout(5000).emitWithAck(evento, nickname)
        } catch {
            // Si pasan los 5 segundos sin respuesta, entra aquí automáticamente
            return crearRespuestaError('El servidor no respondió. Inténtalo de nuevo.')
        }
    }

}
