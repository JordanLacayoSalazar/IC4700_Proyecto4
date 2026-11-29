import DIRECCION_SERVIDOR from './DireccionServidor.js'

export default class RankingApi {
    /*
     * Entradas: temática a consultar, o null para usar la primera configurada.
     * Salidas: promesa con { valido, tematicas, tematica, ranking } o { valido: false, mensaje } si falla.
     * Restricciones: el backend debe exponer GET /api/ranking?tematica=.
     * Objetivo: obtener el ranking histórico de una temática (RF-22).
     */
    static async obtenerRanking(tematica) {
        try {
            const consulta = tematica ? `?tematica=${encodeURIComponent(tematica)}` : ''
            const respuesta = await fetch(`${DIRECCION_SERVIDOR}/api/ranking${consulta}`)
            const datos = await respuesta.json()
            if (!respuesta.ok || !datos.valido) {
                return { valido: false, mensaje: datos.mensaje || 'No se pudo obtener el ranking.' }
            }
            return datos
        } catch {
            return { valido: false, mensaje: 'No se pudo conectar con el servidor.' }
        }
    }
}
