import DIRECCION_SERVIDOR from './DireccionServidor.js'

export default class RankingApi {
    /*
     * Entradas: ninguna.
     * Salidas: promesa con { valido, ganadores } o { valido: false, mensaje } si falla.
     * Restricciones: el backend debe exponer GET /api/ranking.
     * Objetivo: obtener el historial de ganadores guardado en la base de datos (RF-22).
     */
    static async obtenerHistorialGanadores() {
        try {
            const respuesta = await fetch(`${DIRECCION_SERVIDOR}/api/ranking`)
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
