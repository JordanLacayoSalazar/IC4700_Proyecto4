export default class PartidaController {
    nicknameManager
    partidaManager

    /*
     * Entradas: gestores de nickname y de partidas.
     * Salidas: controlador asociado a los servicios del backend.
     * Restricciones: ambos gestores deben ser instancias válidas.
     * Objetivo: almacenar las instancias de los servicios de nicknames y partidas para usarlos en el controlador.
     */
    constructor(nicknameManager, partidaManager) {
        this.nicknameManager = nicknameManager
        this.partidaManager = partidaManager
    }

    /*
     * Entradas: servidor Socket.IO.
     * Salidas: registra la función que prepara los eventos de cada conexión.
     * Restricciones: io debe ser una instancia del servidor Socket.IO.
     * Objetivo: habilitar los eventos de opciones y creación de partida.
     */
    iniciar(io) {
        io.on('connection', this.registrarEventos.bind(this))
    }

    /*
     * Entradas: socket del cliente conectado.
     * Salidas: registra eventos del controlador de partidas para el socket específico.
     * Restricciones: el socket debe estar asociado a un nickname reservado.
     * Objetivo: recibir las solicitudes de configuración y creación.
     */
    registrarEventos(socket) {
        socket.on('partida:opciones', this.enviarOpcionesCreacion.bind(this, socket))
        socket.on('partida:crear', this.crearPartida.bind(this, socket))
    }

    /*
     * Entradas: socket solicitante y acuse de respuesta de Socket.IO.
     * Salidas: opciones de creación o un error si el socket no tiene nickname reservado.
     * Restricciones: solo clientes con nickname reservado pueden consultar las opciones.
     * Objetivo: proporcionar al formulario la configuración vigente del servidor.
     */
    enviarOpcionesCreacion(socket, acuseRecibo) {
        // Por seguridad, se verifica si ya tiene nickname
        const nickname = this.verificarNicknameReservado(socket, acuseRecibo)
        if (!nickname) return

        this.responder(acuseRecibo, {
            valido: true,
            opciones: this.partidaManager.obtenerOpcionesCreacion(),
        })
    }

    /*
     * Entradas: socket solicitante, configuración enviada por el formulario y acuse de Socket.IO.
     * Salidas: resultado de validación y los datos de la partida creada, si tuvo éxito.
     * Restricciones: solo clientes con nickname reservado pueden crear partidas.
     * Objetivo: Delegar la creación al servicio PartidaManager.
     */
    crearPartida(socket, datosPartida, acuseRecibo) {
        // Por seguridad, se verifica si ya tiene nickname
        const nicknameCreador = this.verificarNicknameReservado(socket, acuseRecibo)
        if (!nicknameCreador) return

        const respuesta = this.partidaManager.crearPartida(datosPartida, nicknameCreador)
        this.responder(acuseRecibo, respuesta)
    }

    /*
     * Entradas: socket solicitante y acuse de respuesta de Socket.IO.
     * Salidas: nickname reservado si existe; en caso contrario, responde con error y devuelve null.
     * Restricciones: ninguna.
     * Objetivo: comprobar si un socket ya tiene un nickname establecido.
     */
    verificarNicknameReservado(socket, acuseRecibo) {
        const nickname = this.nicknameManager.obtenerNickname(socket.id)
        if (nickname) return nickname

        const respuesta = {
            valido: false,
            mensaje: 'Debes ingresar con un nickname antes de crear una partida.',
        }
        this.responder(acuseRecibo, respuesta)
        return null
    }

    /*
     * Entradas: acuse opcional de Socket.IO y objeto de respuesta.
     * Salidas: devuelve el resultado al cliente solicitante cuando proporcionó un acuse.
     * Restricciones: el frontend debe emitir el evento con emitWithAck para recibir la respuesta.
     * Objetivo: responder solicitudes sin mezclar transporte Socket.IO con las reglas del servicio.
     */
    responder(acuseRecibo, respuesta) {
        if (typeof acuseRecibo === 'function') {
            acuseRecibo(respuesta)
        }
    }
}
