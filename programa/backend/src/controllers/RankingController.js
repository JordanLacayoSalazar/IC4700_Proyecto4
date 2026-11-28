export default class RankingController {
    repositorioPartidas

    /*
     * Entradas: repositorio de partidas terminadas.
     * Salidas: controlador asociado al repositorio.
     * Restricciones: el repositorio debe implementar obtenerHistorialGanadores.
     * Objetivo: exponer el historial de ganadores por HTTP.
     */
    constructor(repositorioPartidas) {
        this.repositorioPartidas = repositorioPartidas
    }

    /*
     * Entradas: aplicación Express.
     * Salidas: registra la ruta GET /api/ranking.
     * Restricciones: app debe ser una instancia de Express.
     * Objetivo: ofrecer la ruta que lee las partidas guardadas (RF-22).
     */
    iniciar(app) {
        app.get('/api/ranking', this.enviarRanking.bind(this))
    }

    /*
     * Entradas: solicitud y respuesta HTTP de Express.
     * Salidas: JSON con los ganadores o un error 500 si falla la consulta.
     * Restricciones: ninguna.
     * Objetivo: responder al frontend con el historial de ganadores.
     */
    async enviarRanking(_solicitud, respuesta) {
        try {
            const ganadores = await this.repositorioPartidas.obtenerHistorialGanadores()
            respuesta.json({ valido: true, ganadores })
        } catch (error) {
            console.error(`No se pudo consultar el ranking: ${error.message}`)
            respuesta.status(500).json({ valido: false, mensaje: 'No se pudo obtener el ranking.' })
        }
    }
}
