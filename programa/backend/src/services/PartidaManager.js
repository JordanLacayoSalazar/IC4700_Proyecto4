import { randomInt } from 'node:crypto'
import Partida from '../models/Partida.js'
import ValidadorEntradas from '../utils/ValidadorEntradas.js'

export default class PartidaManager {
    configuracion
    partidas = new Map() // Ej: { 'ABC123' => ObjPartida }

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
     * Entradas: ninguna.
     * Salidas: opciones de creación de la configuración del servidor.
     * Restricciones: requiere las secciones salaDeEspera, tematicas y colores.
     * Objetivo: entregar al formulario las temáticas y los límites válidos.
     */
    obtenerOpcionesCreacion() {
        return {
            tematicas: this.configuracion.tematicas,
            cantidadMinimaJugadores: this.configuracion.salaDeEspera.cantidadMinimaJugadores,
            cantidadMaximaJugadores: this.configuracion.colores.length,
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
    crearPartida(datosPartida, nicknameCreador) {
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
            nicknameCreador,
        })

        this.partidas.set(partida.codigo, partida)
        return { valido: true, partida }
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
        const cantidadMaxima = this.configuracion.colores.length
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
