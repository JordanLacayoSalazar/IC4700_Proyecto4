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
        await this.coleccion.createIndex({ fechaFin: -1 })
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
            jugadores: resultadoPartida.jugadores.map((jugador) => ({
                nickname: jugador.nickname,
                color: jugador.color,
                largoFinal: jugador.largoFinal,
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
     * Entradas: ninguna.
     * Salidas: lista de ganadores con nickname, largo, temática, tipo, código y fecha, del más reciente al más antiguo.
     * Restricciones: se consultan como máximo limiteHistorial partidas.
     * Objetivo: entregar el historial de ganadores para el ranking (RF-22).
     */
    async obtenerHistorialGanadores() {
        const limite = this.configuracionBaseDatos.limiteHistorial
        const partidas = this.coleccion
            ? await this.coleccion.find({}, { projection: { _id: 0 } }).sort({ fechaFin: -1 }).limit(limite).toArray()
            : this.partidasEnMemoria.slice(-limite).reverse()

        return partidas.flatMap((partida) => partida.ganadores.map((nickname) => ({
            nickname,
            largo: partida.jugadores.find((jugador) => jugador.nickname === nickname)?.largoFinal ?? 0,
            tematica: partida.tematica,
            tipoJuego: partida.tipoJuego,
            codigo: partida.codigo,
            fechaFin: partida.fechaFin,
        })))
    }
}
