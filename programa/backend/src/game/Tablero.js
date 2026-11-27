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
     * Objetivo: representar el área de juego centralizada en el servidor para RF-10, RF-11 y RF-14.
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
                alimentosComidos: 0,
            }
        }

        for (let indice = 0; indice < Object.keys(jugadores).length; indice += 1) {
            this.alimentos.push(this.obtenerCeldaLibre(posicionesUsadas))
        }
    }

    /*
     * Entradas: conjunto de identificadores de celdas ya ocupadas.
     * Salidas: una celda aleatoria libre que se agrega al conjunto.
     * Restricciones: retorna null si todas las celdas están ocupadas.
     * Objetivo: ubicar serpientes y alimentos en celdas que no estén ocupadas.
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

        if (celdasLibres.length === 0) return null

        const celda = celdasLibres[randomInt(celdasLibres.length)]
        posicionesUsadas.add(this.claveCelda(celda.fila, celda.columna))
        return celda
    }

    /*
     * Entradas: ninguna.
     * Salidas: avanza serpientes, crece al comer e incorpora alimentos en celdas libres.
     * Restricciones: la dirección de cada serpiente se actualiza mediante cambiarDireccion.
     * Objetivo: resolver movimiento RF-13 y consumo de alimentos RF-14 en el servidor.
     */
    avanzar() {
        let alimentosConsumidos = 0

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

            const indiceAlimento = this.alimentos.findIndex(
                (alimento) => alimento.fila === nuevaCabeza.fila
                    && alimento.columna === nuevaCabeza.columna,
            )
            serpiente.cuerpo.unshift(nuevaCabeza)

            if (indiceAlimento >= 0) {
                this.alimentos.splice(indiceAlimento, 1)
                serpiente.alimentosComidos += 1
                alimentosConsumidos += 1
            } else {
                serpiente.cuerpo.pop()
            }
        }

        if (alimentosConsumidos > 0) {
            const posicionesUsadas = new Set()
            for (const serpiente of Object.values(this.serpientes)) {
                for (const celda of serpiente.cuerpo) {
                    posicionesUsadas.add(this.claveCelda(celda.fila, celda.columna))
                }
            }
            for (const alimento of this.alimentos) {
                posicionesUsadas.add(this.claveCelda(alimento.fila, alimento.columna))
            }

            for (let indice = 0; indice < alimentosConsumidos; indice += 1) {
                const alimento = this.obtenerCeldaLibre(posicionesUsadas)
                if (!alimento) break
                this.alimentos.push(alimento)
            }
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
     * Salidas: objeto seguro con las dimensiones, serpientes, contadores y alimentos.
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
                        alimentosComidos: serpiente.alimentosComidos,
                    },
                ]),
            ),
            alimentos: this.alimentos.map((celda) => ({ ...celda })),
        }
    }
}
