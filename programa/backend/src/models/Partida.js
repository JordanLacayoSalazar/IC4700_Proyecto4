export default class Partida {
    codigo
    tipoJuego
    valorObjetivo
    tematica
    cantidadJugadores
    nicknameAnfitrion
    nicknamesUnidos = []
    colorPorNickname = new Map()
    estado
    fechaCreacion
    fechaExpiracion
    tablero
    estadoJuego = 'esperandoListos'
    jugadoresListos = new Set()
    jugadoresRetirados = new Set()
    inicioEn = null
    fechaFinJuego = null
    resultadoPartida = null

    /*
     * Entradas: código único, configuración de juego y nickname del creador.
     * Salidas: instancia de una partida en espera con objetivo y resultado final aún no iniciados.
     * Restricciones: los datos deben haber sido validados por PartidaManager.
     * Objetivo: representar la configuración y el estado inicial de una partida.
     */
    constructor({ codigo, tipoJuego, valorObjetivo, tematica, cantidadJugadores, nicknameAnfitrion, tiempoExpiracionSegundos }) {
        this.codigo = codigo
        this.tipoJuego = tipoJuego
        this.valorObjetivo = valorObjetivo
        this.tematica = tematica
        this.cantidadJugadores = cantidadJugadores
        this.nicknameAnfitrion = nicknameAnfitrion // El creador es el primer anfitrión
        this.nicknamesUnidos = [nicknameAnfitrion]
        this.colorPorNickname.set(nicknameAnfitrion, null)
        this.estado = 'esperando'
        this.fechaCreacion = new Date().toISOString()
        this.fechaExpiracion = new Date(Date.now() + tiempoExpiracionSegundos * 1000).toISOString()
        this.tablero = null
    }
}
