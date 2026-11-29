export default class PartidaController {
    nicknameManager
    partidaManager
    io = null
    salaListaPartidas = 'partidas-por-iniciar'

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
        this.io = io
        this.partidaManager.registrarNotificadorCambios(this.publicarCambioListaPartidas.bind(this))
        this.partidaManager.registrarNotificadorExpiracion(this.publicarCancelacionPartida.bind(this))
        this.partidaManager.registrarNotificadorEstadoJuego(this.publicarEstadoJuego.bind(this))
        this.nicknameManager.registrarLimpiezaDePartidasAlLiberarNickname(
            this.partidaManager.retirarJugadorDePartidas.bind(this.partidaManager),
        )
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
        socket.on('partida:unirse', this.unirseAPartida.bind(this, socket))
        socket.on('partida:color:seleccionar', this.seleccionarColor.bind(this, socket))
        socket.on('partida:editar', this.editarPartida.bind(this, socket))
        socket.on('partida:espera:salir', this.salirDePartidasEnEspera.bind(this, socket))
        socket.on('partida:salir', this.salirDePartidas.bind(this, socket))
        socket.on('partida:sala:salir', this.salirDeSalaEspera.bind(this, socket))
        socket.on('partida:lista:solicitar', this.suscribirListaPartidas.bind(this, socket))
        socket.on('partida:lista:dejar', this.desuscribirListaPartidas.bind(this, socket))
        socket.on('partida:entrar', this.entrarAPartida.bind(this, socket))
        socket.on('partida:juego:listo', this.marcarJugadorListo.bind(this, socket))
        socket.on('partida:juego:direccion', this.cambiarDireccion.bind(this, socket))
    }

    /*
     * Entradas: socket solicitante y acuse de respuesta de Socket.IO.
     * Salidas: opciones de creación o un error si el socket no tiene nickname reservado.
     * Restricciones: solo clientes con nickname reservado pueden consultar las opciones.
     * Objetivo: proporcionar al formulario la configuración vigente del servidor.
     */
    enviarOpcionesCreacion(socket, acuseRecibo) {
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
    async crearPartida(socket, datosPartida, acuseRecibo) {
        const nicknameAnfitrion = this.verificarNicknameReservado(socket, acuseRecibo)
        if (!nicknameAnfitrion) return

        const respuesta = this.partidaManager.crearPartida(datosPartida, nicknameAnfitrion)
        if (respuesta.valido) {
            await socket.join(`partida:${respuesta.partida.codigo}`)
        }
        this.responder(acuseRecibo, respuesta)
    }

    /*
     * Entradas: socket solicitante, código de partida y acuse de Socket.IO.
     * Salidas: resultado de la solicitud para unirse a la partida.
     * Restricciones: el socket debe tener un nickname reservado y la partida debe tener cupo.
     * Objetivo: delegar la unión al PartidaManager y responder al cliente solicitante.
     */
    async unirseAPartida(socket, solicitud, acuseRecibo) {
        const nickname = this.verificarNicknameReservado(socket, acuseRecibo)
        if (!nickname) return

        const respuesta = this.partidaManager.unirseAPartida(solicitud.codigoPartida, nickname)
        if (respuesta.valido) {
            await socket.join(`partida:${solicitud.codigoPartida}`)
        }
        this.responder(acuseRecibo, respuesta)
    }

    /*
     * Entradas: socket solicitante, código y color elegido, y acuse de Socket.IO.
     * Salidas: resultado de reservar el color en una partida en espera.
     * Restricciones: el socket debe tener nickname reservado y pertenecer a la partida.
     * Objetivo: permitir que el creador elija un color y delegar su validación al PartidaManager.
     */
    seleccionarColor(socket, solicitud, acuseRecibo) {
        const nickname = this.verificarNicknameReservado(socket, acuseRecibo)
        if (!nickname) return

        const respuesta = this.partidaManager.seleccionarColor(
            solicitud.codigoPartida,
            nickname,
            solicitud.color,
        )
        this.responder(acuseRecibo, respuesta)
    }

    /*
     * Entradas: socket solicitante, { codigoPartida, datosPartida } y acuse de Socket.IO.
     * Salidas: resultado de editar la configuración de la partida en espera.
     * Restricciones: el socket debe tener nickname reservado y ser el anfitrión de la sala.
     * Objetivo: delegar la edición al PartidaManager para que valide y avise a la sala.
     */
    editarPartida(socket, solicitud, acuseRecibo) {
        const nickname = this.verificarNicknameReservado(socket, acuseRecibo)
        if (!nickname) return

        const respuesta = this.partidaManager.editarPartida(
            solicitud && solicitud.codigoPartida,
            nickname,
            solicitud && solicitud.datosPartida,
        )
        this.responder(acuseRecibo, respuesta)
    }

    /*
     * Entradas: socket solicitante, código de partida y acuse de respuesta.
     * Salidas: tablero generado o error de validación; lo comparte con todos los miembros de la sala.
     * Restricciones: la partida debe estar llena, todos deben tener color y el nickname debe pertenecer a ella.
     * Objetivo: implementar RF-09 al cargar el tablero único para todos los jugadores cuando entra el juego.
     */
    async entrarAPartida(socket, solicitud, acuseRecibo) {
        const nickname = this.verificarNicknameReservado(socket, acuseRecibo)
        if (!nickname) return

        const codigoPartida = solicitud && solicitud.codigoPartida
        await socket.join(`partida:${codigoPartida}`)
        const respuesta = this.partidaManager.entrarAPartida(codigoPartida, nickname)

        if (respuesta.valido) {
            this.io.to(`partida:${respuesta.codigo}`).emit('partida:juego:cargada', {
                codigo: respuesta.codigo,
                tablero: respuesta.tablero,
                objetivoPartida: respuesta.objetivoPartida,
            })
        }

        this.responder(acuseRecibo, respuesta)
    }

    /*
     * Entradas: socket solicitante, código de partida y acuse de Socket.IO.
     * Salidas: confirma la preparación y, cuando todos estén listos, comienza la cuenta regresiva compartida.
     * Restricciones: solo se acepta a un nickname reservado que pertenezca a una partida cargada.
     * Objetivo: coordinar RF-12 en el servidor a partir de la tecla U.
     */
    marcarJugadorListo(socket, solicitud, acuseRecibo) {
        const nickname = this.verificarNicknameReservado(socket, acuseRecibo)
        if (!nickname) return

        const respuesta = this.partidaManager.marcarJugadorListo(
            solicitud && solicitud.codigoPartida,
            nickname,
        )
        this.responder(acuseRecibo, respuesta)
    }

    /*
     * Entradas: socket solicitante, código de partida, dirección y acuse de Socket.IO.
     * Salidas: confirma el cambio o descarta las flechas recibidas antes del inicio.
     * Restricciones: solo se aceptan jugadores participantes y direcciones cardinales conocidas.
     * Objetivo: aplicar los controles únicamente después del arranque autorizado por el servidor.
     */
    cambiarDireccion(socket, solicitud, acuseRecibo) {
        const nickname = this.verificarNicknameReservado(socket, acuseRecibo)
        if (!nickname) return

        const respuesta = this.partidaManager.cambiarDireccion(
            solicitud && solicitud.codigoPartida,
            nickname,
            solicitud && solicitud.direccion,
        )
        this.responder(acuseRecibo, respuesta)
    }

    /*
     * Entradas: socket solicitante y acuse de respuesta de Socket.IO.
     * Salidas: retira al nickname de las partidas en espera y confirma la operación.
     * Restricciones: requiere que el socket conserve un nickname reservado.
     * Objetivo: liberar el cupo de la sala al salir de esta pantalla sin cerrar la sesión del nickname.
     */
    salirDePartidasEnEspera(socket, acuseRecibo) {
        const nickname = this.verificarNicknameReservado(socket, acuseRecibo)
        if (!nickname) return

        const partidasRetiradas = this.partidaManager.liberarNicknameDePartidasEnEspera(nickname)
        // Respuesta técnica de cantidad de partidas retiradas del nickname. El usuario final nunca ve esta respuesta.
        this.responder(acuseRecibo, { valido: true, partidasRetiradas })
    }

    /*
     * Entradas: socket solicitante y acuse de respuesta de Socket.IO.
     * Salidas: retira al nickname de salas en espera y partidas en juego, y confirma la operación.
     * Restricciones: requiere que el socket conserve un nickname reservado.
     * Objetivo: permitir volver al menú desde cualquier pantalla sin dejar cupos ni serpientes huérfanas.
     */
    salirDePartidas(socket, acuseRecibo) {
        const nickname = this.verificarNicknameReservado(socket, acuseRecibo)
        if (!nickname) return

        const partidasRetiradas = this.partidaManager.retirarJugadorDePartidas(nickname)
        this.responder(acuseRecibo, { valido: true, partidasRetiradas })
    }

    /*
     * Entradas: socket solicitante, código de partida y acuse de respuesta.
     * Salidas: resultado de salir de la sala; indica si la partida se eliminó al quedar vacía.
     * Restricciones: el socket debe tener nickname reservado y pertenecer a la partida en espera.
     * Objetivo: retirarse de una sala específica sin liberar el nickname del usuario.
     */
    salirDeSalaEspera(socket, codigoPartida, acuseRecibo) {
        const nickname = this.verificarNicknameReservado(socket, acuseRecibo)
        if (!nickname) return

        const respuesta = this.partidaManager.salirDePartidaEnEspera(codigoPartida, nickname)
        this.responder(acuseRecibo, respuesta)
    }

    /*
     * Entradas: socket solicitante y acuse de respuesta de Socket.IO.
     * Salidas: agrega el socket a la sala de actualizaciones y devuelve la lista de partidas actual.
     * Restricciones: el socket debe tener un nickname reservado.
     * Objetivo: iniciar la suscripción en tiempo real a las partidas por iniciar.
     */
    async suscribirListaPartidas(socket, acuseRecibo) {
        const nickname = this.verificarNicknameReservado(socket, acuseRecibo)
        if (!nickname) return

        // 'join' une el socket a la sala de la lista de partidas para que reciba
        // emisiones dirigidas a esa sala (p. ej., io.to(this.salaListaPartidas).emit(...)) cuando 
        // cambien las partidas.
        await socket.join(this.salaListaPartidas)
        this.responder(acuseRecibo, {
            valido: true,
            partidas: this.partidaManager.obtenerPartidasEsperando(),
        })
    }

    /*
     * Entradas: socket que deja de consultar las partidas por iniciar.
     * Salidas: retira el socket de la sala de actualizaciones.
     * Restricciones: socket debe ser una conexión activa de Socket.IO.
     * Objetivo: dejar de enviar actualizaciones cuando el usuario sale de la pantalla de partidas.
     */
    desuscribirListaPartidas(socket) {
        socket.leave(this.salaListaPartidas)
    }

    /*
     * Entradas: ninguna.
     * Salidas: emite a los suscriptores la lista actualizada de partidas por iniciar.
     * Restricciones: io debe haberse asignado en iniciar y PartidaManager debe entregar la lista de partidas actual.
     * Objetivo: mantener actualizada la lista en el frontend cuando cambia la lista interna de partidas.
     */
    publicarCambioListaPartidas(codigoPartida) {
        // Evita fallar si la instancia principal del servidor de Socket.IO aún no fue asignada.
        if (!this.io) return

        // Envía la lista vigente a todos los clientes suscritos en la sala.
        this.io.to(this.salaListaPartidas).emit(
            'partida:lista:actualizada',
            this.partidaManager.obtenerPartidasEsperando(),
        )

        if (codigoPartida) {
            const resumenPartida = this.partidaManager.obtenerResumenPartida(codigoPartida)
            if (resumenPartida) {
                this.io.emit('partida:sala:actualizada', resumenPartida)
            }
        }
    }

    /*
     * Entradas: código de partida y estado autoritativo actualizado por PartidaManager.
     * Salidas: envía el estado del juego a todos los sockets de la sala.
     * Restricciones: io debe haberse asignado en iniciar.
     * Objetivo: sincronizar jugadores listos, cuenta regresiva y movimientos en RF-12.
     */
    publicarEstadoJuego(codigoPartida, estadoJuego) {
        if (!this.io) return
        this.io.to(`partida:${codigoPartida}`).emit('partida:juego:estado', estadoJuego)
    }

    /*
     * Entradas: código de la partida cuyo tiempo de espera venció.
     * Salidas: emite un aviso de cancelación a los clientes conectados.
     * Restricciones: io debe estar asignado; cada cliente filtra el aviso por código de partida.
     * Objetivo: informar en tiempo real a los participantes cuando expira su partida.
     */
    publicarCancelacionPartida(codigoPartida) {
        if (!this.io) return

        this.io.emit('partida:sala:cancelada', {
            codigo: codigoPartida,
            mensaje: 'Se agotó el tiempo de espera y la partida fue cancelada.',
        })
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
            mensaje: 'Debes ingresar con un nickname antes de utilizar las partidas.',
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
