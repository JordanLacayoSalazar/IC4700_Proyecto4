export default class NicknameController {
    nicknameManager

    /*
     * Entradas: instancia del servicio NicknameManager.
     * Salidas: crea el controlador asociado al servicio.
     * Restricciones: el servicio debe implementar consulta, reserva y liberación de nicknames.
     * Objetivo: almacenar la instancia de NicknameManager para su uso en el controlador.
     */
    constructor(nicknameManager) {
        this.nicknameManager = nicknameManager
    }

    /*
     * Entradas: instancia del servidor Socket.IO.
     * Salidas: registra la función que prepara los eventos de cada conexión.
     * Restricciones: io debe ser una instancia del servidor Socket.IO.
     * Objetivo: recibir conexiones y manejarlas en este controlador.
     */
    iniciar(io) {
        io.on('connection', this.registrarEventos.bind(this))
    }

    /*
     * Entradas: socket de un cliente recién conectado.
     * Salidas: registra los eventos de consultar, reservar y desconectar.
     * Restricciones: socket debe tener el identificador asignado por Socket.IO.
     * Objetivo: establecer los puntos de entrada de nickname:verificar y nickname:reservar.
     */
    registrarEventos(socket) {
        socket.on('nickname:verificar', this.verificarNicknameDisponible.bind(this, socket))
        socket.on('nickname:reservar', this.reservarNickname.bind(this, socket))
        socket.on('nickname:liberar', this.liberarNickname.bind(this, socket))
        socket.on('disconnect', this.desconectarSocket.bind(this, socket))
    }

    /*
     * Entradas: socket solicitante, nickname y acuse de respuesta de Socket.IO.
     * Salidas: envía al cliente el resultado de disponibilidad.
     * Restricciones: el cliente usa el acuse para recibir la respuesta y resolver su solicitud.
     * Objetivo: atender el evento nickname:verificar dentro de la capa controlador.
     */
    verificarNicknameDisponible(socket, nickname, acuseRecibo) {
        const respuesta = this.nicknameManager.verificarDisponibilidad(socket.id, nickname)
        this.responder(acuseRecibo, respuesta)
    }

    /*
     * Entradas: socket solicitante, nickname y acuse de respuesta de Socket.IO.
     * Salidas: envía al cliente el resultado de la reserva.
     * Restricciones: el cliente usa el acuse para recibir la respuesta y resolver su solicitud.
     * Objetivo: atender nickname:reservar sin poner reglas de negocio en el transporte.
     */
    reservarNickname(socket, nickname, acuseRecibo) {
        const respuesta = this.nicknameManager.reservarNickname(socket.id, nickname)
        this.responder(acuseRecibo, respuesta)
    }

    /*
     * Entradas: socket solicitante, dato del evento y acuse de respuesta de Socket.IO.
     * Salidas: libera la reserva del socket y devuelve el resultado al cliente.
     * Restricciones: solo libera el nickname asociado al ID del socket solicitante.
     * Objetivo: permitir que el jugador salga del menú y libere su nickname.
     */
    liberarNickname(socket, ...argumentosEvento) {
        const acuseRecibo = argumentosEvento.at(-1)
        const liberado = this.nicknameManager.liberarNickname(socket.id)
        const respuesta = { valido: true, liberado }
        this.responder(acuseRecibo, respuesta)
    }

    /*
     * Entradas: socket que Socket.IO desconectó.
     * Salidas: pide al servicio liberar la reserva ligada al ID de ese socket.
     * Restricciones: el ID es el asignado por Socket.IO.
     * Objetivo: liberar el nickname cuando termina la conexión.
     */
    desconectarSocket(socket) {
        this.nicknameManager.liberarNickname(socket.id)
    }

    /*
     * Entradas: acuse de Socket.IO y objeto de respuesta.
     * Salidas: devuelve el resultado del evento al cliente solicitante.
     * Restricciones: el API del frontend debe emitir el evento incluyendo el acuse.
     * Objetivo: responder a la solicitud del frontend.
     */
    responder(acuseRecibo, respuesta) {
        if (typeof acuseRecibo === 'function') {
            // acuseRecibo es una función creada automáticamente por Socket.IO.
            // Envía una señal al frontend con la respuesta pasada como argumento.
            // Se encarga de confirmar que el backend procesó la solicitud.
            acuseRecibo(respuesta)
        }
    }
}
