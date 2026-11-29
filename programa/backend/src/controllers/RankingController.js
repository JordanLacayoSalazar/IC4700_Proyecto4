export default class RankingController {
    repositorioPartidas
    tematicas

    /*
     * Entradas: repositorio de partidas terminadas y temáticas configuradas.
     * Salidas: controlador asociado al repositorio.
     * Restricciones: el repositorio debe implementar obtenerRanking; tematicas no debe estar vacía.
     * Objetivo: exponer el ranking histórico por HTTP.
     */
    constructor(repositorioPartidas, tematicas) {
        this.repositorioPartidas = repositorioPartidas
        this.tematicas = tematicas
    }

    /*
     * Entradas: aplicación Express.
     * Salidas: registra la ruta GET /api/ranking?tematica=.
     * Restricciones: app debe ser una instancia de Express.
     * Objetivo: ofrecer la ruta que lee las partidas guardadas (RF-22).
     */
    iniciar(app) {
        app.get('/api/ranking', this.enviarRanking.bind(this))
    }

    /*
     * Entradas: solicitud HTTP con el parámetro tematica (opcional) y respuesta de Express.
     * Salidas: JSON con las temáticas disponibles y el ranking de la temática pedida; 400 o 500 si falla.
     * Restricciones: tematica debe estar en config.json; si no se envía, se usa la primera.
     * Objetivo: responder con el ranking histórico de una sola temática.
     */
    async enviarRanking(solicitud, respuesta) {
        const tematica = solicitud.query.tematica || this.tematicas[0]
        if (!this.tematicas.includes(tematica)) {
            respuesta.status(400).json({ valido: false, mensaje: 'La temática solicitada no existe.' })
            return
        }

        try {
            const ranking = await this.repositorioPartidas.obtenerRanking(tematica)
            respuesta.json({ valido: true, tematicas: this.tematicas, tematica, ranking })
        } catch (error) {
            console.error(`No se pudo consultar el ranking: ${error.message}`)
            respuesta.status(500).json({ valido: false, mensaje: 'No se pudo obtener el ranking.' })
        }
    }
}
