import SocketClient from '../socket/SocketClient.js'

export default class NicknameApi {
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
    static emitirConRespuesta(evento, nickname) {
        return SocketClient.emitirConRespuesta(evento, nickname, {
            propiedades: {
                disponible: false,
                reservado: false,
            },
            sinConexion: 'No hay conexión con el servidor',
            sinRespuesta: 'El servidor no respondió. Inténtalo de nuevo.',
        })
    }

}
