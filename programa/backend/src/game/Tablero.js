import { randomInt } from 'node:crypto'

export default class Tablero {
    tamano
    celdasPorJugador
    serpientes
    alimentos

    /*
     * Entradas: cantidad de jugadores y mapa de colores por nickname.
     * Salidas: tablero cuadrado de 11n x 11n con serpientes y un alimento por jugador.
     * Restricciones: cantidadJugadores debe ser positiva y el mapa debe incluir los participantes.
     * Objetivo: representar el área de juego centralizada en el servidor para RF-10 y RF-11.
     */
    constructor(cantidadJugadores, jugadores, celdasPorJugador) {
        this.celdasPorJugador = celdasPorJugador
        this.tamano = 11 * cantidadJugadores
        this.serpientes = {}
        this.alimentos = []

        const posicionesUsadas = new Set()
        for (const nickname of Object.keys(jugadores)) {
            const celda = this.obtenerCeldaLibre(posicionesUsadas)
            const direccionesValidas = [
                { fila: -1, columna: 0 },
                { fila: 1, columna: 0 },
                { fila: 0, columna: -1 },
                { fila: 0, columna: 1 },
            ].filter((direccion) => (
                celda.fila + direccion.fila >= 0
                && celda.fila + direccion.fila < this.tamano
                && celda.columna + direccion.columna >= 0
                && celda.columna + direccion.columna < this.tamano
            ))

            this.serpientes[nickname] = {
                color: jugadores[nickname]?.color || null,
                cuerpo: [celda],
                direccion: direccionesValidas[randomInt(direccionesValidas.length)],
            }
        }

        for (let indice = 0; indice < Object.keys(jugadores).length; indice += 1) {
            this.alimentos.push(this.obtenerCeldaLibre(posicionesUsadas))
        }
    }

    /*
     * Entradas: conjunto de identificadores de celdas ya ocupadas.
     * Salidas: una celda aleatoria libre que se agrega al conjunto.
     * Restricciones: debe quedar al menos una celda libre en el tablero.
     * Objetivo: evitar colisiones entre serpientes y alimentos iniciales.
     */
    obtenerCeldaLibre(posicionesUsadas) {
        const celdasLibres = []
        for (let fila = 0; fila < this.tamano; fila += 1) {
            for (let columna = 0; columna < this.tamano; columna += 1) {
                if (!posicionesUsadas.has(this.claveCelda(fila, columna))) {
                    celdasLibres.push({ fila, columna })
                }
            }
        }

        const celda = celdasLibres[randomInt(celdasLibres.length)]
        posicionesUsadas.add(this.claveCelda(celda.fila, celda.columna))
        return celda
    }

    /*
     * Entradas: ninguna.
     * Salidas: avanza una celda las serpientes en su dirección vigente.
     * Restricciones: la dirección de cada serpiente se actualiza mediante cambiarDireccion.
     * Objetivo: iniciar el movimiento sincronizado del tablero al terminar la cuenta regresiva de RF-12.
     */
    avanzar() {
        for (const serpiente of Object.values(this.serpientes)) {
            const cabeza = serpiente.cuerpo[0]
            const nuevaCabeza = {
                fila: cabeza.fila + serpiente.direccion.fila,
                columna: cabeza.columna + serpiente.direccion.columna,
            }

            if (
                nuevaCabeza.fila < 0
                || nuevaCabeza.fila >= this.tamano
                || nuevaCabeza.columna < 0
                || nuevaCabeza.columna >= this.tamano
            ) {
                continue
            }

            serpiente.cuerpo = [nuevaCabeza, ...serpiente.cuerpo.slice(0, -1)]
        }
    }

    /*
     * Entradas: nickname de jugador y dirección cardinal.
     * Salidas: true si cambió la dirección; false si el jugador no existe o la dirección no es válida.
     * Restricciones: solo se aceptan movimientos cardinales.
     * Objetivo: actualizar la dirección de una serpiente para los controles posteriores al arranque.
     */
    cambiarDireccion(nickname, direccion) {
        const direcciones = {
            arriba: { fila: -1, columna: 0 },
            abajo: { fila: 1, columna: 0 },
            izquierda: { fila: 0, columna: -1 },
            derecha: { fila: 0, columna: 1 },
        }
        const serpiente = this.serpientes[nickname]
        if (!serpiente || !direcciones[direccion]) return false

        serpiente.direccion = direcciones[direccion]
        return true
    }

    /*
     * Entradas: fila y columna de una celda.
     * Salidas: identificador único utilizado para evitar celdas iniciales repetidas.
     * Restricciones: fila y columna deben pertenecer al tablero.
     * Objetivo: comprobar rápidamente si una posición ya está ocupada.
     */
    claveCelda(fila, columna) {
        return `${fila}:${columna}`
    }

    /*
     * Entradas: ninguna.
     * Salidas: objeto seguro con las dimensiones, serpientes y alimentos iniciales.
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
            alimentos: this.alimentos.map((celda) => ({ ...celda })),
        }
    }
}
