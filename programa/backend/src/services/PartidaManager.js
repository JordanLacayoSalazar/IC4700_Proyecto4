import { randomInt } from 'node:crypto'
import Partida from '../models/Partida.js'
import ValidadorEntradas from '../utils/ValidadorEntradas.js'

export default class PartidaManager {
    configuracion
    partidas = new Map() // Ej: { 'ABC123' => ObjPartida }
    partidasTemporizadoresExpiracion = new Map()
    notificadorCambios = null

    /*
     * Entradas: configuración validada desde config.json.
     * Salidas: instancia de PartidaManager con una colección en memoria de partidas.
     * Restricciones: ninguna.
     * Objetivo: mantener las partidas creadas y aplicar los límites configurados por el servidor.
     */
    constructor(configuracion) {
        this.configuracion = configuracion
    }

    /*
     * Entradas: función que notifica cambios en la lista de partidas.
     * Salidas: registra la función para llamarla cuando se cree, inicie o cancele una partida.
     * Restricciones: notificador debe ser una función.
     * Objetivo: permitir que el controlador actualice a los clientes suscritos sin acoplar el servicio a Socket.IO.
     */
    registrarNotificadorCambios(notificador) {
        this.notificadorCambios = notificador
    }

    /*
     * Entradas: ninguna.
     * Salidas: invoca el notificador registrado, si existe.
     * Restricciones: ninguna.
     * Objetivo: avisar al controlador cuando cambia la lista de partidas por iniciar.
     */
    notificarCambioPartidas() {
        if (typeof this.notificadorCambios === 'function') {
            this.notificadorCambios()
        }
    }

    /*
     * Entradas: ninguna.
     * Salidas: opciones de creación de la configuración del servidor.
     * Restricciones: requiere las secciones salaDeEspera y tematicas de la configuración validada.
     * Objetivo: entregar al formulario las temáticas y los límites válidos.
     */
    obtenerOpcionesCreacion() {
        return {
            tematicas: this.configuracion.tematicas,
            cantidadMinimaJugadores: this.configuracion.salaDeEspera.cantidadMinimaJugadores,
            cantidadMaximaJugadores: this.configuracion.salaDeEspera.cantidadMaximaJugadores,
        }
    }

    /*
     * Entradas: ninguna.
     * Salidas: lista segura de partidas que siguen esperando jugadores.
     * Restricciones: considera únicamente partidas con estado "esperando".
     * Objetivo: proporcionar los datos necesarios para que los clientes consulten las salas disponibles.
     */
    obtenerPartidasEsperando() {
        return Array.from(this.partidas.values())
            .filter((partida) => partida.estado === 'esperando')
            .map((partida) => ({
                codigo: partida.codigo,
                tematica: partida.tematica,
                tipoJuego: partida.tipoJuego,
                valorObjetivo: partida.valorObjetivo,
                cantidadJugadores: partida.cantidadJugadores,
                cantidadJugadoresUnidos: partida.nicknamesUnidos.length,
                jugadoresUnidos: [...partida.nicknamesUnidos],
                fechaExpiracion: partida.fechaExpiracion,
            }))
    }

    /*
     * Entradas: nickname cuya reserva se está liberando.
     * Salidas: cantidad de partidas en espera de las que se retiró al nickname.
     * Restricciones: solo modifica partidas que continúan en estado "esperando".
     * Objetivo: liberar los cupos al abandonar la aplicación y eliminar las salas que queden vacías.
     */
    liberarNicknameDePartidasEnEspera(nickname) {
        let partidasModificadas = 0

        for (const partida of this.partidas.values()) {
            if (partida.estado !== 'esperando') continue // La partida inició

            const indiceNickname = partida.nicknamesUnidos.indexOf(nickname)
            if (indiceNickname === -1) continue // No está en la sala de espera

            partida.nicknamesUnidos.splice(indiceNickname, 1)
            partidasModificadas += 1

            if (partida.nicknamesUnidos.length === 0) {
                this.eliminarPartidaEnEspera(partida.codigo, false)
            }
        }

        if (partidasModificadas > 0) {
            this.notificarCambioPartidas()
        }

        return partidasModificadas
    }

    /*
     * Entradas: código de partida y nickname que abandona la sala.
     * Salidas: resultado de la salida e indicador de si la partida fue eliminada.
     * Restricciones: solo se puede salir de una partida existente que siga esperando y a la que pertenezca el nickname.
     * Objetivo: liberar un cupo al retirarse de la sala y borrar la partida cuando ya no tenga participantes.
     */
    salirDePartidaEnEspera(codigo, nickname) {
        const partida = this.partidas.get(codigo)
        if (!partida || partida.estado !== 'esperando') {
            return { valido: false, mensaje: 'La partida ya no está disponible.' }
        }

        const indiceNickname = partida.nicknamesUnidos.indexOf(nickname)
        if (indiceNickname === -1) {
            return { valido: false, mensaje: 'No formas parte de esta sala de espera.' }
        }

        partida.nicknamesUnidos.splice(indiceNickname, 1)
        const partidaEliminada = partida.nicknamesUnidos.length === 0

        if (partidaEliminada) {
            this.eliminarPartidaEnEspera(codigo)
        } else {
            this.notificarCambioPartidas()
        }

        return { valido: true, partidaEliminada }
    }

    /*
     * Entradas: código de una partida que sigue en espera.
     * Salidas: true si se eliminó la partida o false si ya no existía o había iniciado.
     * Restricciones: solo elimina partidas cuyo estado sea "esperando".
     * Objetivo: cancelar el temporizador y quitar de memoria una sala que quedó sin jugadores.
     */
    eliminarPartidaEnEspera(codigo, notificar = true) {
        const partida = this.partidas.get(codigo)
        if (!partida || partida.estado !== 'esperando') return false

        const temporizador = this.partidasTemporizadoresExpiracion.get(codigo)
        if (temporizador) clearTimeout(temporizador)
        this.partidasTemporizadoresExpiracion.delete(codigo)
        this.partidas.delete(codigo)
        if (notificar) this.notificarCambioPartidas()
        return true
    }

    /*
     * Entradas: código de partida y nickname de la persona que quiere unirse.
     * Salidas: resultado de la solicitud; al aceptarla, agrega el nickname a los participantes.
     * Restricciones: la partida debe existir, seguir esperando, tener cupo y no incluir ya al nickname.
     * Objetivo: permitir que una persona se una a una partida disponible y actualizar la lista en vivo.
     */
    unirseAPartida(codigo, nickname) {
        const partida = this.partidas.get(codigo)
        if (!partida || partida.estado !== 'esperando') {
            return { valido: false, mensaje: 'La partida ya no está disponible.' }
        }

        if (partida.nicknamesUnidos.includes(nickname)) {
            return { valido: false, mensaje: 'Ya formas parte de esta partida.' }
        }

        if (partida.nicknamesUnidos.length >= partida.cantidadJugadores) {
            return { valido: false, mensaje: 'La partida ya está llena.' }
        }

        partida.nicknamesUnidos.push(nickname)
        this.notificarCambioPartidas()
        return {
            valido: true,
            partida: {
                codigo: partida.codigo,
                fechaExpiracion: partida.fechaExpiracion,
                nicknamesUnidos: [...partida.nicknamesUnidos],
            },
        }
    }

    /*
     * Entradas: objeto de datos solicitados para crear la partida y nickname autenticado del creador.
     * Salidas: respuesta de validación y, si es válida, la partida creada y guardada en memoria.
     * Restricciones: tipoJuego debe ser tiempo o largo; el tiempo admite hasta un decimal mayor que cero y
     *               el largo debe ser un entero mayor que uno;
     *               la temática y cantidad de jugadores deben cumplir config.json.
     * Objetivo: validar la solicitud, construir Partida y conservarla en la colección del servidor.
     */
    crearPartida(datosPartida, nicknameAnfitrion) {
        const resultadoValidacion = this.validarDatosCreacion(datosPartida)
        if (!resultadoValidacion.valido) {
            return resultadoValidacion
        }

        const partida = new Partida({
            codigo: this.generarCodigoUnico(),
            tipoJuego: datosPartida.tipoJuego.trim().toLowerCase(),
            // En Tiempo, el valorObjetivo son minutos, y en Largo, es la longitud que la serpiente debe alcanzar.
            valorObjetivo: datosPartida.valorObjetivo,
            tematica: datosPartida.tematica,
            cantidadJugadores: datosPartida.cantidadJugadores,
            nicknameAnfitrion,
            tiempoExpiracionSegundos: this.configuracion.salaDeEspera.tiempoExpiracionSegundos,
        })

        this.partidas.set(partida.codigo, partida)
        this.programarExpiracionPartida(partida.codigo)
        this.notificarCambioPartidas()
        return { valido: true, partida }
    }

    /*
     * Entradas: código de una partida recién creada.
     * Salidas: guarda un temporizador que cancela la partida cuando vence su plazo de espera.
     * Restricciones: la partida debe existir y el tiempo de expiración debe provenir de config.json validado.
     * Objetivo: aplicar salaDeEspera.tiempoExpiracionSegundos a cada partida creada.
     */
    programarExpiracionPartida(codigo) {
        const tiempoExpiracionMilisegundos = this.configuracion.salaDeEspera.tiempoExpiracionSegundos * 1000
        const temporizador = setTimeout(() => this.expirarPartida(codigo), tiempoExpiracionMilisegundos)
        this.partidasTemporizadoresExpiracion.set(codigo, temporizador)
    }

    /*
     * Entradas: código de la partida cuyo tiempo de espera venció.
     * Salidas: true si eliminó una partida que seguía esperando o false si ya no existe o inició.
     * Restricciones: solo elimina partidas con estado "esperando".
     * Objetivo: cancelar salas que no comenzaron dentro del plazo configurado y actualizar la lista en vivo.
     */
    expirarPartida(codigo) {
        this.partidasTemporizadoresExpiracion.delete(codigo)
        const partida = this.partidas.get(codigo)

        if (!partida || partida.estado !== 'esperando') return false

        this.partidas.delete(codigo)
        this.notificarCambioPartidas()
        return true
    }

    /*
     * Entradas: código de una partida que terminó su preparación y va a iniciar.
     * Salidas: resultado que indica si cambió la partida a estado "iniciada".
     * Restricciones: la partida debe existir y seguir en estado "esperando".
     * Objetivo: cancelar la expiración de la sala cuando el flujo de juego la inicie.
     */
    iniciarPartida(codigo) {
        const partida = this.partidas.get(codigo)
        if (!partida || partida.estado !== 'esperando') {
            return { valido: false, mensaje: 'La partida no existe o ya inició.' }
        }

        const temporizador = this.partidasTemporizadoresExpiracion.get(codigo)
        if (temporizador) clearTimeout(temporizador)
        this.partidasTemporizadoresExpiracion.delete(codigo)
        partida.estado = 'iniciada'
        this.notificarCambioPartidas()

        return { valido: true }
    }

    /*
     * Entradas: datos enviados por el cliente.
     * Salidas: resultado válido o, si falla, mensaje y campo asociado cuando el error pertenece a un campo.
     * Restricciones: verifica la estructura, el tipo, la duración o largo objetivo, la temática y el rango de jugadores.
     * Objetivo: verificar que todos los datos de la partida ingresados sean seguros.
     */
    validarDatosCreacion(datosPartida) {
        if (!ValidadorEntradas.esObjetoJSON(datosPartida)) {
            return { valido: false, mensaje: 'La configuración de la partida debe ser un objeto válido.' }
        }

        if (typeof datosPartida.tipoJuego !== 'string') {
            return { valido: false, campo: 'tipoJuego', mensaje: 'Selecciona un tipo de juego válido.' }
        }

        const tipoJuego = datosPartida.tipoJuego.trim().toLowerCase()
        if (tipoJuego !== 'tiempo' && tipoJuego !== 'largo') {
            return { valido: false, campo: 'tipoJuego', mensaje: 'El tipo de juego debe ser Tiempo o Largo.' }
        }

        if (tipoJuego === 'tiempo') {
            if (datosPartida.valorObjetivo === 0) {
                return {
                    valido: false,
                    campo: 'valorObjetivo',
                    mensaje: 'No es posible crear una partida con una duración de 0 minutos.',
                }
            }

            if (datosPartida.valorObjetivo < 0 || !ValidadorEntradas.esNumeroConMaximoUnDecimal(datosPartida.valorObjetivo)) {
                return {
                    valido: false,
                    campo: 'valorObjetivo',
                    mensaje: 'La duración debe ser positiva y tener como máximo un decimal.',
                }
            }
        } else {
            if (!ValidadorEntradas.esEnteroPositivo(datosPartida.valorObjetivo)) {
                return { valido: false, campo: 'valorObjetivo', mensaje: 'El largo objetivo debe ser un entero positivo.' }
            }

            if (datosPartida.valorObjetivo === 1) {
                return { valido: false, campo: 'valorObjetivo', mensaje: 'El largo objetivo debe ser mayor que 1.' }
            }
        }

        if (!this.configuracion.tematicas.includes(datosPartida.tematica)) {
            return { valido: false, campo: 'tematica', mensaje: 'Seleccione una temática disponible.' }
        }

        const cantidadMinima = this.configuracion.salaDeEspera.cantidadMinimaJugadores
        const cantidadMaxima = this.configuracion.salaDeEspera.cantidadMaximaJugadores
        if (!ValidadorEntradas.esEnteroPositivo(datosPartida.cantidadJugadores) ||
            datosPartida.cantidadJugadores < cantidadMinima ||
            datosPartida.cantidadJugadores > cantidadMaxima) {
            return {
                valido: false,
                campo: 'cantidadJugadores',
                mensaje: `La cantidad de jugadores debe estar entre ${cantidadMinima} y ${cantidadMaxima}.`,
            }
        }

        return { valido: true }
    }

    /*
     * Entradas: ninguna.
     * Salidas: código alfanumérico único según la longitud configurada.
     * Restricciones: se realizan hasta 100 intentos para evitar colisiones con partidas existentes.
     * Objetivo: asignar un identificador público a cada partida creada.
     */
    generarCodigoUnico() {
        const caracteres = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'
        const longitud = this.configuracion.salaDeEspera.longitudCodigoPartida

        for (let intento = 0; intento < 100; intento += 1) {
            let codigo = ''
            for (let indice = 0; indice < longitud; indice += 1) {
                codigo += caracteres[randomInt(caracteres.length)]
            }
            if (!this.partidas.has(codigo)) return codigo
        }

        throw new Error('No se pudo generar un código único para la partida.')
    }
}
