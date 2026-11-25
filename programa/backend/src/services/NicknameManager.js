export default class NicknameManager {
    longitudMinima
    longitudMaxima
    limpiezaDePartidasAlLiberarNickname = null
    socketIdPorNickname = new Map() // Mapa para buscar un nickname mediante socket ID. Ej: { 'jordan' => 'socket-123' }
    nicknamePorSocketId = new Map() // Mapa para buscar un socket ID mediante nickname Ej: { 'socket-123' => 'jordan' }

    /*
     * Entradas: configuracionNickname (con longitudMinima y longitudMaxima).
     * Salidas: instancia de NicknameManager con mapas vacíos para las reservas de apodos.
     * Restricciones: recibe la sección nickname validada por ConfigManager.
     * Objetivo: mantener los nicknames reservados por las conexiones activas.
     */
    constructor(configuracionNickname) {
        this.longitudMinima = configuracionNickname.longitudMinima
        this.longitudMaxima = configuracionNickname.longitudMaxima
    }

    /*
     * Entradas: función que limpia las partidas en espera asociadas a un nickname liberado.
     * Salidas: registra la limpieza que se ejecutará junto con la liberación del nickname.
     * Restricciones: limpieza debe ser una función.
     * Objetivo: evitar que el cupo del jugador quede ocupado al salir del menú o desconectarse.
     */
    registrarLimpiezaDePartidasAlLiberarNickname(metodoLimpieza) {
        this.limpiezaDePartidasAlLiberarNickname = metodoLimpieza
    }

    /*
     * Entradas: socket solicitante y nickname.
     * Salidas: devuelve un objeto que indica si el nombre es valido (true o false),
     *          si está disponible (true o false), el nickname normalizado y un mensaje.
     * Restricciones: verifica disponibilidad pero no reserva el nickname.
     * Objetivo: permitir al cliente consultar el nickname mientras escribe.
     */
    verificarDisponibilidad(socketId, nickname) {
        const resultadoFormato = this.validarFormatoNickname(nickname)
        if (!resultadoFormato.valido) {
            return {
                valido: false,
                disponible: false,
                mensaje: resultadoFormato.mensaje,
            }
        }

        const propietarioSocketId = this.socketIdPorNickname.get(resultadoFormato.nicknameNormalizado)
        const disponible = propietarioSocketId === undefined || propietarioSocketId === socketId

        return {
            valido: true,
            disponible,
            nicknameNormalizado: resultadoFormato.nicknameNormalizado,
            mensaje: disponible ? 'Nickname disponible.' : 'Ese nickname ya está en uso.',
        }
    }

    /*
     * Entradas: socket solicitante y nickname.
     * Salidas: reserva el nickname y retorna un objeto que indica si el nombre es valido,
     *          si está disponible, si está reservado, el nickname normalizado y un mensaje.
     * Restricciones: el nickname debe seguir disponible para poder reservar
     * Objetivo: agregar el nuevo nickname a socketIdPorNickname y nicknamePorSocketId,
     *           evitando que dos clientes reclamen el mismo nickname simultáneamente.
     */
    reservarNickname(socketId, nickname) {
        // Se verifica la disponibilidad nuevamente considerando la posibilidad de que, justo en el
        // momento de reservar, el nombre ya acaba de ser ocupado.
        const resultadoDisponibilidad = this.verificarDisponibilidad(socketId, nickname)
        if (!resultadoDisponibilidad.valido || !resultadoDisponibilidad.disponible) {
            return {
                ...resultadoDisponibilidad,
                reservado: false,
            }
        }
        // Por seguridad: caso raro en el que el socket aún tenga nickname, por lo que se reemplaza.
        this.liberarNickname(socketId)
        this.socketIdPorNickname.set(resultadoDisponibilidad.nicknameNormalizado, socketId)
        this.nicknamePorSocketId.set(socketId, resultadoDisponibilidad.nicknameNormalizado)

        return {
            valido: true,
            disponible: true,
            reservado: true,
            nickname: resultadoDisponibilidad.nicknameNormalizado,
            mensaje: 'Nickname reservado.',
        }
    }

    /*
     * Entradas: ID del socket cuya reserva se consulta.
     * Salidas: nickname normalizado del socket o undefined si no tiene uno.
     * Restricciones: el socketId debe ser el identificador asignado por Socket.IO.
     * Objetivo: permitir a otros controladores identificar al cliente sin exponer el mapa interno.
     */
    obtenerNickname(socketId) {
        return this.nicknamePorSocketId.get(socketId)
    }

    /*
     * Entradas: socket que se desconectó o que está reemplazando su nickname.
     * Salidas: libera su reserva si tenía una. No devuelve valor.
     * Restricciones: solo elimina el nickname si aún pertenece a este socket.
     * Objetivo: evitar que nicknames de conexiones cerradas permanezcan ocupados.
     */
    liberarNickname(socketId) {
        const nicknameNormalizado = this.nicknamePorSocketId.get(socketId)

        // Si el socket no tiene un nickname registrado, no hay ninguna reserva de nickname que liberar.
        if (nicknameNormalizado === undefined) {
            return false
        }

        // Se comprueba que el nickname todavía pertenezca a este socket antes de borrarlo,
        // para no liberar por error una reserva que ya se haya asignado a otra conexión.
        // Si los mapas quedaron desactualizados y el nickname ahora pertenece a otro socket,
        // no se borra esa reserva para no liberar el nickname de otra conexión.
        if (this.socketIdPorNickname.get(nicknameNormalizado) === socketId) {
            // Al desconectarse el socket, también se limpia su nickname en las salas de espera donde estaba.
            if (typeof this.limpiezaDePartidasAlLiberarNickname === 'function') {
                this.limpiezaDePartidasAlLiberarNickname(nicknameNormalizado)
            }

            this.socketIdPorNickname.delete(nicknameNormalizado)
        }

        // Se elimina siempre la relación inversa de este socket. Si los mapas estaban
        // desactualizados, esto quita la referencia vieja sin afectar al otro socket.
        this.nicknamePorSocketId.delete(socketId)
        return true
    }

    /*
     * Entradas: dato recibido como nickname.
     * Salidas: objeto que indica si el formato es válido y entrega el nickname normalizado.
     * Restricciones: debe ser texto con la longitud configurada. Quita espacios externos,
     *                convierte a minúsculas y normaliza Unicode.
     * Objetivo: Objetivo: validar un nickname y normalizarlo para usarlo en el método
     *           verificarDisponibilidad con el fin de ver si ya existe en la partida
     */
    validarFormatoNickname(nickname) {
        if (typeof nickname !== 'string') {
            return { valido: false, mensaje: 'El nickname debe ser texto.' }
        }

        const nicknameNormalizado = nickname.trim().toLowerCase().normalize('NFC')
        const longitud = [...nicknameNormalizado].length
        if (longitud < this.longitudMinima || longitud > this.longitudMaxima) {
            return {
                valido: false,
                mensaje: `El nickname debe tener entre ${this.longitudMinima} y ${this.longitudMaxima} caracteres.`,
            }
        }

        return {
            valido: true,
            nicknameNormalizado,
            mensaje: 'El formato del nickname es válido.',
        }
    }
}
