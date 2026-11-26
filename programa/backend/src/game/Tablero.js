import { randomInt } from 'node:crypto'

export default class Tablero {
    tamano
    celdasPorJugador
    serpientes

    /*
     * Entradas: cantidad de jugadores y mapa de colores por nickname.
     * Salidas: tablero cuadrado de 11n x 11n y posiciones iniciales únicas.
     * Restricciones: cantidadJugadores debe ser positiva y el mapa debe incluir los participantes.
     * Objetivo: representar el área de juego centralizada en el servidor para RF-10.
     */
    constructor(cantidadJugadores, jugadores, celdasPorJugador) {
        this.celdasPorJugador = celdasPorJugador
        this.tamano = 11 * cantidadJugadores
        this.serpientes = {}

        const posicionesUsadas = new Set()
        for (const nickname of Object.keys(jugadores)) {
            let fila
            let columna
            do {
                fila = randomInt(this.tamano)
                columna = randomInt(this.tamano)
            } while (posicionesUsadas.has(this.claveCelda(fila, columna)))

            posicionesUsadas.add(this.claveCelda(fila, columna))
            this.serpientes[nickname] = {
                color: jugadores[nickname]?.color || null,
                cuerpo: [{ fila, columna }],
            }
        }
    }

    /*
     * Entradas: fila y columna de una celda.
     * Salidas: identificador único utilizado para evitar posiciones iniciales repetidas.
     * Restricciones: fila y columna deben pertenecer al tablero.
     * Objetivo: comprobar rápidamente si una posición ya está ocupada por una serpiente.
     */
    claveCelda(fila, columna) {
        return `${fila}:${columna}`
    }

    /*
     * Entradas: ninguna.
     * Salidas: objeto seguro con las dimensiones y las serpientes iniciales.
     * Restricciones: ninguna.
     * Objetivo: enviar al frontend únicamente los datos necesarios para dibujar el tablero.
     */
    serializar() {
        return {
            tamano: this.tamano,
            celdasPorJugador: this.celdasPorJugador,
            serpientes: Object.fromEntries(
                Object.entries(this.serpientes).map(([nickname, serpiente]) => [
                    nickname,
                    {
                        color: serpiente.color,
                        cuerpo: serpiente.cuerpo.map((celda) => ({ ...celda })),
                    },
                ]),
            ),
        }
    }
}
