import { randomInt } from 'node:crypto'
import Partida from '../models/Partida.js'
import ValidadorEntradas from '../utils/ValidadorEntradas.js'
import Tablero from '../game/Tablero.js'

export default class PartidaManager {
    configuracion
    partidas = new Map() // Ej: { 'ABC123' => ObjPartida }
    partidasTemporizadoresExpiracion = new Map()
    partidasTemporizadoresInicio = new Map()
    partidasIntervalosMovimiento = new Map()
    partidasIntervalosVeneno = new Map()
    notificadorCambios = null
    notificadorExpiracion = null
    notificadorEstadoJuego = null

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
     * Entradas: función que avisa que venció el tiempo de espera de una partida.
     * Salidas: registra el notificador de expiración.
     * Restricciones: notificador debe ser una función.
     * Objetivo: permitir que el controlador avise en tiempo real a los jugadores de una sala cancelada.
     */
    registrarNotificadorExpiracion(notificador) {
        this.notificadorExpiracion = notificador
    }

    /*
     * Entradas: función que publica cambios del estado del juego.
     * Salidas: registra el notificador utilizado por el controlador Socket.IO.
     * Restricciones: notificador debe ser una función.
     * Objetivo: mantener la coordinación de la partida en el servicio sin acoplarlo al transporte.
     */
    registrarNotificadorEstadoJuego(notificador) {
        this.notificadorEstadoJuego = notificador
    }

    /*
     * Entradas: ninguna.
     * Salidas: invoca el notificador registrado con el código modificado, si existe.
     * Restricciones: ninguna.
     * Objetivo: avisar al controlador para actualizar la lista y, si aplica, el estado de una sala.
     */
    notificarCambioPartidas(codigoPartida) {
        if (typeof this.notificadorCambios === 'function') {
            this.notificadorCambios(codigoPartida)
        }
    }

    /*
     * Entradas: partida cuya preparación, inicio o movimiento cambió.
     * Salidas: emite el estado del juego a través del notificador registrado.
     * Restricciones: la partida debe tener un tablero.
     * Objetivo: distribuir un estado autoritativo a todos los participantes de la partida.
     */
    notificarEstadoJuego(partida) {
        if (typeof this.notificadorEstadoJuego !== 'function' || !partida?.tablero) return

        this.notificadorEstadoJuego(partida.codigo, {
            codigo: partida.codigo,
            estado: partida.estadoJuego,
            jugadoresListos: [...partida.jugadoresListos],
            cantidadJugadores: partida.cantidadJugadores,
            inicioEn: partida.inicioEn,
            objetivoPartida: this.crearObjetivoPartida(partida),
            tablero: partida.tablero.serializar(),
        })
    }

    /*
     * Entradas: partida con su tipo de juego, valor objetivo y posible instante límite.
     * Salidas: objetivo sincronizado y tiempo restante calculado por el servidor.
     * Restricciones: para partidas de largo, tiempoRestanteSegundos queda null.
     * Objetivo: enviar a todos los clientes los datos necesarios para RF-17.
     */
    crearObjetivoPartida(partida) {
        return {
            tipoJuego: partida.tipoJuego,
            valorObjetivo: partida.valorObjetivo,
            fechaFinJuego: partida.fechaFinJuego,
            tiempoRestanteSegundos: partida.fechaFinJuego
                ? Math.max(0, Math.ceil((partida.fechaFinJuego - Date.now()) / 1000))
                : null,
        }
    }

    /*
     * Entradas: ninguna.
     * Salidas: opciones de creación de la configuración del servidor.
     * Restricciones: requiere las secciones salaDeEspera, tematicas y colores de la configuración validada.
     * Objetivo: entregar al formulario las temáticas y los límites válidos.
     */
    obtenerOpcionesCreacion() {
        return {
            tematicas: this.configuracion.tematicas,
            colores: this.configuracion.colores,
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
            .map((partida) => this.crearResumenPartida(partida))
    }

    /*
     * Entradas: código de partida cuya información actual se solicita.
     * Salidas: resumen público de la partida o null si ya no está esperando.
     * Restricciones: solo devuelve partidas guardadas con estado "esperando".
     * Objetivo: proporcionar al controlador el estado de una sala para emitir actualizaciones en vivo.
     */
    obtenerResumenPartida(codigo) {
        const partida = this.partidas.get(codigo)
        if (!partida || partida.estado !== 'esperando') return null
        return this.crearResumenPartida(partida)
    }

    /*
     * Entradas: instancia de una partida en espera.
     * Salidas: representación pública con jugadores, colores ocupados y colores disponibles.
     * Restricciones: partida debe ser una instancia guardada por este gestor.
     * Objetivo: compartir el estado necesario para mostrar las salas y elegir colores sin exponer el modelo interno.
     */
    crearResumenPartida(partida) {
        const coloresOcupados = Array.from(partida.colorPorNickname.values()).filter((color) => color !== null)

        return {
            codigo: partida.codigo,
            tipoJuego: partida.tipoJuego,
            valorObjetivo: partida.valorObjetivo,
            tematica: partida.tematica,
            cantidadJugadores: partida.cantidadJugadores,
            cantidadJugadoresUnidos: partida.nicknamesUnidos.length,
            jugadoresUnidos: [...partida.nicknamesUnidos],
            colorPorNickname: Object.fromEntries(partida.colorPorNickname),
            paletaColores: [...this.configuracion.colores],
            coloresOcupados,
            coloresDisponibles: this.configuracion.colores.filter((color) => !coloresOcupados.includes(color)),
            fechaExpiracion: partida.fechaExpiracion,
        }
    }

    /*
     * Entradas: nickname cuya reserva se está liberando.
     * Salidas: cantidad de partidas en espera de las que se retiró al nickname.
     * Restricciones: solo modifica partidas que continúan en estado "esperando".
     * Objetivo: liberar los cupos al abandonar la aplicación y eliminar las salas que queden vacías.
     */
    liberarNicknameDePartidasEnEspera(nickname) {
        let partidasModificadas = 0
        const codigosPartidasConJugadores = []

        for (const partida of this.partidas.values()) {
            if (partida.estado !== 'esperando') continue // La partida inició

            const indiceNickname = partida.nicknamesUnidos.indexOf(nickname)
            if (indiceNickname === -1) continue // No está en la sala de espera

            partida.nicknamesUnidos.splice(indiceNickname, 1)
            partida.colorPorNickname.delete(nickname)
            partidasModificadas += 1

            if (partida.nicknamesUnidos.length === 0) {
                this.eliminarPartidaEnEspera(partida.codigo, false)
            } else {
                codigosPartidasConJugadores.push(partida.codigo)
            }
        }

        if (partidasModificadas > 0) {
            if (codigosPartidasConJugadores.length === 0) {
                this.notificarCambioPartidas()
            } else {
                codigosPartidasConJugadores.forEach((codigo) => this.notificarCambioPartidas(codigo))
            }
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
        partida.colorPorNickname.delete(nickname)
        const partidaEliminada = partida.nicknamesUnidos.length === 0

        if (partidaEliminada) {
            this.eliminarPartidaEnEspera(codigo)
        } else {
            this.notificarCambioPartidas(codigo)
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
     * Objetivo: agregar a la persona a la sala de espera para que elija su color desde esa pantalla.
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
        partida.colorPorNickname.set(nickname, null)
        this.notificarCambioPartidas(codigo)
        return {
            valido: true,
            partida: this.crearResumenPartida(partida),
        }
    }

    /*
     * Entradas: código de partida, nickname participante y color que desea reservar.
     * Salidas: resultado de la operación y resumen actualizado de la sala si fue aceptada.
     * Restricciones: el nickname debe pertenecer a la partida en espera y el color debe estar en config.json y libre.
     * Objetivo: permitir al creador elegir un color y evitar que dos serpientes compartan el mismo.
     */
    seleccionarColor(codigo, nickname, color) {
        const partida = this.partidas.get(codigo)
        if (!partida || partida.estado !== 'esperando') {
            return { valido: false, mensaje: 'La partida ya no está disponible.' }
        }

        if (!partida.nicknamesUnidos.includes(nickname)) {
            return { valido: false, mensaje: 'No formas parte de esta sala de espera.' }
        }

        const resultadoColor = this.validarColorDisponible(partida, nickname, color)
        if (!resultadoColor.valido) return resultadoColor

        partida.colorPorNickname.set(nickname, color)
        this.notificarCambioPartidas(codigo)
        return { valido: true, partida: this.crearResumenPartida(partida) }
    }

    /*
     * Entradas: partida, nickname que solicita un color y valor de color solicitado.
     * Salidas: objeto válido o error que explica por qué no puede reservarse el color.
     * Restricciones: el color debe aparecer en config.json y no pertenecer a otro jugador.
     * Objetivo: aplicar la validación autoritativa de colores en el servidor.
     */
    validarColorDisponible(partida, nickname, color) {
        if (!this.configuracion.colores.includes(color)) {
            return { valido: false, campo: 'color', mensaje: 'Selecciona un color disponible.' }
        }

        const colorUsadoPorOtroJugador = partida.nicknamesUnidos.some((nicknameUnido) =>
            nicknameUnido !== nickname && partida.colorPorNickname.get(nicknameUnido) === color,
        )

        if (colorUsadoPorOtroJugador) {
            return { valido: false, campo: 'color', mensaje: 'Ese color ya fue elegido por otro jugador.' }
        }

        return { valido: true }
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
        this.notificarCambioPartidas(partida.codigo)
        return { valido: true, partida: this.crearResumenPartida(partida) }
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

        if (typeof this.notificadorExpiracion === 'function') {
            this.notificadorExpiracion(codigo)
        }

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
     * Entradas: código de partida y nickname que confirma estar listo con la tecla U.
     * Salidas: estado actualizado; al estar todos listos programa una cuenta regresiva compartida.
     * Restricciones: el jugador debe pertenecer a la partida y el tablero debe estar cargado.
     * Objetivo: iniciar RF-12 únicamente cuando todos los participantes estén preparados.
     */
    marcarJugadorListo(codigo, nickname) {
        const partida = this.partidas.get(codigo)
        if (!partida || partida.estado !== 'iniciada' || !partida.tablero) {
            return { valido: false, mensaje: 'La partida no está lista para iniciar.' }
        }
        if (!partida.nicknamesUnidos.includes(nickname)) {
            return { valido: false, mensaje: 'No formas parte de esta partida.' }
        }
        if (partida.estadoJuego !== 'esperandoListos') {
            return {
                valido: true,
                estado: partida.estadoJuego,
                jugadoresListos: [...partida.jugadoresListos],
                cantidadJugadores: partida.cantidadJugadores,
                inicioEn: partida.inicioEn,
            }
        }

        partida.jugadoresListos.add(nickname)
        if (partida.jugadoresListos.size === partida.cantidadJugadores) {
            partida.estadoJuego = 'cuentaRegresiva'
            partida.inicioEn = Date.now() + this.configuracion.juego.cuentaRegresivaSegundos * 1000
            const temporizador = setTimeout(
                this.iniciarMovimiento.bind(this, codigo),
                this.configuracion.juego.cuentaRegresivaSegundos * 1000,
            )
            this.partidasTemporizadoresInicio.set(codigo, temporizador)
        }

        this.notificarEstadoJuego(partida)
        return {
            valido: true,
            estado: partida.estadoJuego,
            jugadoresListos: [...partida.jugadoresListos],
            cantidadJugadores: partida.cantidadJugadores,
            inicioEn: partida.inicioEn,
        }
    }

    /*
     * Entradas: código de la partida cuya cuenta regresiva terminó.
     * Salidas: actualiza y publica el tablero, además de gestionar el intervalo de veneno.
     * Restricciones: solo inicia si la partida continúa en cuenta regresiva.
     * Objetivo: coordinar movimiento RF-13, colisiones RF-15 y veneno RF-16 en el servidor.
     */
    iniciarMovimiento(codigo) {
        const partida = this.partidas.get(codigo)
        this.partidasTemporizadoresInicio.delete(codigo)
        if (!partida || partida.estadoJuego !== 'cuentaRegresiva') return

        partida.estadoJuego = 'enCurso'
        partida.inicioEn = null
        partida.fechaFinJuego = partida.tipoJuego === 'tiempo'
            ? Date.now() + partida.valorObjetivo * 60 * 1000
            : null
        this.notificarEstadoJuego(partida)

        const intervaloMilisegundos = 1000 / this.configuracion.juego.movimientosPorSegundo
        const intervaloMovimiento = setInterval(() => {
            const partidaActual = this.partidas.get(codigo)
            if (!partidaActual || partidaActual.estadoJuego !== 'enCurso') {
                clearInterval(intervaloMovimiento)
                this.partidasIntervalosMovimiento.delete(codigo)
                return
            }

            partidaActual.tablero.avanzar(this.configuracion.juego)
            if (!partidaActual.tablero.haySerpientesVivas()) {
                partidaActual.estadoJuego = 'terminada'
                this.detenerTemporizadoresJuego(codigo)
                this.notificarEstadoJuego(partidaActual)
                return
            }
            this.notificarEstadoJuego(partidaActual)
        }, intervaloMilisegundos)
        this.partidasIntervalosMovimiento.set(codigo, intervaloMovimiento)

        const intervaloVeneno = setInterval(() => {
            const partidaActual = this.partidas.get(codigo)
            if (!partidaActual || partidaActual.estadoJuego !== 'enCurso') {
                clearInterval(intervaloVeneno)
                this.partidasIntervalosVeneno.delete(codigo)
                return
            }

            partidaActual.tablero.actualizarVenenos(this.configuracion.juego.veneno)
            this.notificarEstadoJuego(partidaActual)
        }, this.configuracion.juego.veneno.intervaloAparicionSegundos * 1000)
        this.partidasIntervalosVeneno.set(codigo, intervaloVeneno)
    }

    /*
     * Entradas: código de partida cuyos procesos periódicos deben detenerse.
     * Salidas: cancela los intervalos de movimiento y veneno registrados para esa partida.
     * Restricciones: limpia solo temporizadores existentes para el código recibido.
     * Objetivo: liberar recursos cuando todos los jugadores quedan eliminados.
     */
    detenerTemporizadoresJuego(codigo) {
        const intervaloMovimiento = this.partidasIntervalosMovimiento.get(codigo)
        if (intervaloMovimiento) clearInterval(intervaloMovimiento)
        this.partidasIntervalosMovimiento.delete(codigo)

        const intervaloVeneno = this.partidasIntervalosVeneno.get(codigo)
        if (intervaloVeneno) clearInterval(intervaloVeneno)
        this.partidasIntervalosVeneno.delete(codigo)
    }

    /*
     * Entradas: código, nickname y dirección cardinal enviada desde el cliente.
     * Salidas: resultado de aplicar la dirección solo cuando el juego está en curso.
     * Restricciones: direcciones inválidas y pulsaciones anteriores al inicio no alteran el tablero.
     * Objetivo: mantener en el servidor las reglas de movimiento y descartar flechas prematuras.
     */
    cambiarDireccion(codigo, nickname, direccion) {
        const partida = this.partidas.get(codigo)
        if (!partida || !partida.nicknamesUnidos.includes(nickname) || !partida.tablero) {
            return { valido: false, mensaje: 'No formas parte de esta partida.' }
        }
        if (partida.estadoJuego !== 'enCurso') {
            return { valido: true, ignorado: true }
        }
        if (partida.tablero.serpientes[nickname]?.eliminada) {
            return { valido: false, mensaje: 'Tu serpiente fue eliminada.' }
        }
        if (!partida.tablero.cambiarDireccion(nickname, direccion)) {
            return { valido: false, mensaje: 'La dirección recibida no es válida.' }
        }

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

    /*
     * Entradas: código de partida y nickname que solicita cargar el juego.
     * Salidas: resultado válido con tablero serializado o error autorizado.
     * Restricciones: la partida debe estar llena, tener colores asignados y seguir esperando.
     * Objetivo: implementar RF-09 y habilitar RF-10 al convertir una sala completa en tablero.
     */
    entrarAPartida(codigo, nickname) {
        const partida = this.partidas.get(codigo)
        if (!partida) {
            return { valido: false, mensaje: 'La partida ya no está disponible para entrar.' }
        }

        if (!partida.nicknamesUnidos.includes(nickname)) {
            return { valido: false, mensaje: 'No formas parte de esta partida.' }
        }

        if (partida.estado === 'iniciada' && partida.tablero) {
            return {
                valido: true,
                codigo: partida.codigo,
                tablero: partida.tablero.serializar(),
                objetivoPartida: this.crearObjetivoPartida(partida),
            }
        }

        if (partida.estado !== 'esperando') {
            return { valido: false, mensaje: 'La partida no está disponible para cargar el tablero.' }
        }

        if (partida.nicknamesUnidos.length !== partida.cantidadJugadores) {
            return { valido: false, mensaje: 'Aún faltan jugadores para entrar al tablero.' }
        }

        const jugadoresSinColor = partida.nicknamesUnidos.filter(
            (jugador) => partida.colorPorNickname.get(jugador) === null,
        )
        if (jugadoresSinColor.length > 0) {
            return { valido: false, mensaje: 'Todos los jugadores deben elegir un color.' }
        }

        if (!partida.tablero) {
            const jugadoresConColor = {}
            for (const jugador of partida.nicknamesUnidos) {
                jugadoresConColor[jugador] = { color: partida.colorPorNickname.get(jugador) }
            }

            partida.tablero = new Tablero(
                partida.cantidadJugadores,
                jugadoresConColor,
                this.configuracion.juego.celdasPorJugador,
            )
            partida.estado = 'iniciada'

            const temporizador = this.partidasTemporizadoresExpiracion.get(codigo)
            if (temporizador) clearTimeout(temporizador)
            this.partidasTemporizadoresExpiracion.delete(codigo)
            this.notificarCambioPartidas()
        }

        return {
            valido: true,
            codigo: partida.codigo,
            tablero: partida.tablero.serializar(),
            objetivoPartida: this.crearObjetivoPartida(partida),
        }
    }
}
