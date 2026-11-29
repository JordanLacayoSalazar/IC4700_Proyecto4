import { MongoClient } from 'mongodb'

export default class RepositorioPartidas {
    configuracionBaseDatos
    cliente = null
    coleccion = null
    partidasEnMemoria = []

    /*
     * Entradas: sección baseDatos validada de config.json.
     * Salidas: repositorio sin conexión que guarda en memoria hasta conectarse.
     * Restricciones: debe incluir nombre, coleccionPartidas y limiteHistorial.
     * Objetivo: centralizar el almacenamiento de partidas terminadas (RF-21).
     */
    constructor(configuracionBaseDatos) {
        this.configuracionBaseDatos = configuracionBaseDatos
    }

    /*
     * Entradas: URI de conexión de MongoDB, normalmente desde MONGODB_URI.
     * Salidas: true si se conectó a MongoDB; false si no se recibió URI.
     * Restricciones: lanza un error si la URI es inválida o el servidor no responde.
     * Objetivo: abrir la conexión persistente usada por el ranking.
     */
    async conectar(uriConexion) {
        if (!uriConexion) return false

        this.cliente = new MongoClient(uriConexion, { serverSelectionTimeoutMS: 8000 })
        await this.cliente.connect()
        this.coleccion = this.cliente
            .db(this.configuracionBaseDatos.nombre)
            .collection(this.configuracionBaseDatos.coleccionPartidas)
        await this.coleccion.createIndex({ tematica: 1 })
        return true
    }

    /*
     * Entradas: ninguna.
     * Salidas: true si las partidas se guardan en MongoDB.
     * Restricciones: ninguna.
     * Objetivo: informar el modo de almacenamiento activo.
     */
    usaBaseDatos() {
        return this.coleccion !== null
    }

    /*
     * Entradas: resultado final calculado por PartidaManager.
     * Salidas: promesa que se resuelve cuando el registro queda guardado.
     * Restricciones: el resultado debe incluir código, temática, tipo, jugadores y ganadores.
     * Objetivo: guardar cada partida terminada con sus jugadores, largos y ganadores (RF-21).
     */
    async guardarPartida(resultadoPartida) {
        const registro = {
            codigo: resultadoPartida.codigo,
            tematica: resultadoPartida.tematica,
            tipoJuego: resultadoPartida.tipoJuego,
            valorObjetivo: resultadoPartida.valorObjetivo,
            motivoFin: resultadoPartida.motivoFin,
            duracionSegundos: resultadoPartida.duracionSegundos ?? null,
            jugadores: resultadoPartida.jugadores.map((jugador) => ({
                nickname: jugador.nickname,
                color: jugador.color,
                largoFinal: jugador.largoFinal,
                alimentosComidos: jugador.alimentosComidos ?? 0,
                venenosComidos: jugador.venenosComidos ?? 0,
                puesto: jugador.puesto,
            })),
            ganadores: [...resultadoPartida.ganadores],
            fechaFin: new Date(),
        }

        if (this.coleccion) {
            await this.coleccion.insertOne(registro)
            return
        }
        this.partidasEnMemoria.push(registro)
    }

    /*
     * Entradas: temática a consultar, por ejemplo 'Estándar' o 'Fruit mix'.
     * Salidas: lista con el mejor resultado histórico de cada ganador, ordenada del mejor al peor.
     * Restricciones: devuelve como máximo limiteHistorial jugadores; las temáticas nunca se mezclan.
     * Objetivo: entregar el ranking histórico de una temática (RF-22).
     */
    async obtenerRanking(tematica) {
        const partidas = this.coleccion
            ? await this.coleccion.find({ tematica }, { projection: { _id: 0 } }).toArray()
            : this.partidasEnMemoria.filter((partida) => partida.tematica === tematica)

        const mejoresPorJugador = new Map()
        for (const partida of partidas) {
            for (const nickname of partida.ganadores) {
                const jugador = partida.jugadores.find((participante) => participante.nickname === nickname)
                const resultado = {
                    nickname,
                    largo: jugador?.largoFinal ?? 0,
                    duracionSegundos: this.obtenerDuracionSegundos(partida),
                    valorObjetivo: partida.valorObjetivo,
                    tematica: partida.tematica,
                    codigo: partida.codigo,
                    fechaFin: partida.fechaFin,
                }
                const mejorActual = mejoresPorJugador.get(nickname)
                const victorias = (mejorActual?.victorias ?? 0) + 1
                if (!mejorActual || this.compararResultados(resultado, mejorActual) < 0) {
                    mejoresPorJugador.set(nickname, { ...resultado, victorias })
                } else {
                    mejorActual.victorias = victorias
                }
            }
        }

        return Array.from(mejoresPorJugador.values())
            .sort((primero, segundo) => this.compararResultados(primero, segundo))
            .slice(0, this.configuracionBaseDatos.limiteHistorial)
    }

    /*
     * Entradas: registro de una partida guardada.
     * Salidas: segundos que duró el juego, o null si no se conoce.
     * Restricciones: los registros antiguos de tipo tiempo usan su duración configurada.
     * Objetivo: desempatar el ranking por quién logró el resultado en menos tiempo.
     */
    obtenerDuracionSegundos(partida) {
        if (Number.isFinite(partida.duracionSegundos)) return partida.duracionSegundos
        return partida.tipoJuego === 'tiempo' ? Math.round(partida.valorObjetivo * 60) : null
    }

    /*
     * Entradas: dos resultados con largo, duracionSegundos y fechaFin.
     * Salidas: número negativo si el primero es mejor, positivo si es peor.
     * Restricciones: una duración desconocida cuenta como la peor.
     * Objetivo: ordenar por mayor largo, luego menor duración y luego quién lo logró primero.
     */
    compararResultados(primero, segundo) {
        const duracionPrimero = primero.duracionSegundos ?? Number.MAX_SAFE_INTEGER
        const duracionSegundo = segundo.duracionSegundos ?? Number.MAX_SAFE_INTEGER
        return segundo.largo - primero.largo
            || duracionPrimero - duracionSegundo
            || new Date(primero.fechaFin) - new Date(segundo.fechaFin)
    }
}
