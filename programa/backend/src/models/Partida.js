export default class Partida {
    codigo
    tipoJuego
    valorObjetivo
    tematica
    cantidadJugadores
    nicknameCreador
    estado
    fechaCreacion

    /*
     * Entradas: código único, configuración de juego y nickname del creador.
     * Salidas: instancia de una partida en espera.
     * Restricciones: los datos deben haber sido validados por PartidaManager.
     * Objetivo: representar la configuración y el estado inicial de una partida.
     */
    constructor({ codigo, tipoJuego, valorObjetivo, tematica, cantidadJugadores, nicknameCreador }) {
        this.codigo = codigo
        this.tipoJuego = tipoJuego
        this.valorObjetivo = valorObjetivo
        this.tematica = tematica
        this.cantidadJugadores = cantidadJugadores
        this.nicknameCreador = nicknameCreador
        this.estado = 'esperando'
        this.fechaCreacion = new Date().toISOString()
    }
}
