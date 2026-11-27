import { randomInt } from 'node:crypto'

export default class Tablero {
    tamano
    celdasPorJugador
    serpientes
    alimentos
    venenos

    /*
     * Entradas: cantidad de jugadores y mapa de colores por nickname.
     * Salidas: tablero cuadrado de 11n x 11n con serpientes y un alimento por jugador.
     * Restricciones: cantidadJugadores debe ser positiva y el mapa debe incluir los participantes.
     * Objetivo: representar el estado autoritativo centralizado para RF-10 a RF-16.
     */
    constructor(cantidadJugadores, jugadores, celdasPorJugador) {
        this.celdasPorJugador = celdasPorJugador
        this.tamano = 11 * cantidadJugadores
        this.serpientes = {}
        this.alimentos = []
        this.venenos = []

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
                venenosComidos: 0,
                detenidaPorColision: false,
                inmovilizadaHasta: null,
                eliminada: false,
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
    obtenerCeldaLibre(posicionesUsadas, celdaExcluir = null) {
        const celdasLibres = []
        for (let fila = 0; fila < this.tamano; fila += 1) {
            for (let columna = 0; columna < this.tamano; columna += 1) {
                const clave = this.claveCelda(fila, columna)
                const esCeldaExcluida = celdaExcluir
                    && celdaExcluir.fila === fila
                    && celdaExcluir.columna === columna
                if (!posicionesUsadas.has(clave) && !esCeldaExcluida) {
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
     * Entradas: penalizaciones e inmovilización definidas en la configuración del juego.
     * Salidas: mueve serpientes activas y procesa alimentos, venenos y colisiones.
     * Restricciones: los movimientos y colisiones se resuelven desde las posiciones previas al tick.
     * Objetivo: aplicar RF-13 a RF-16 de forma autoritativa en el servidor.
     */
    avanzar(configuracionJuego) {
        const movimientos = new Map()
        const colisionadas = new Set()
        const instanteActual = Date.now()

        for (const [nickname, serpiente] of Object.entries(this.serpientes)) {
            if (serpiente.inmovilizadaHasta && serpiente.inmovilizadaHasta <= instanteActual) {
                serpiente.inmovilizadaHasta = null
            }

            if (
                serpiente.eliminada
                || serpiente.detenidaPorColision
                || serpiente.inmovilizadaHasta
            ) {
                continue
            }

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
                colisionadas.add(nickname)
                continue
            }

            movimientos.set(nickname, { serpiente, nuevaCabeza })
        }

        for (const [nickname, movimiento] of movimientos) {
            const { nuevaCabeza } = movimiento
            const cuerpoPropio = this.serpientes[nickname].cuerpo.slice(1)
            if (cuerpoPropio.some((celda) => this.mismaCelda(celda, nuevaCabeza))) {
                colisionadas.add(nickname)
            }

            for (const [otroNickname, otraSerpiente] of Object.entries(this.serpientes)) {
                if (otroNickname === nickname || otraSerpiente.eliminada) continue
                const cuerpoOtro = otraSerpiente.cuerpo.slice(1)
                if (cuerpoOtro.some((celda) => this.mismaCelda(celda, nuevaCabeza))) {
                    colisionadas.add(nickname)
                }
            }
        }

        const listaMovimientos = Array.from(movimientos.entries())
        for (let indice = 0; indice < listaMovimientos.length; indice += 1) {
            const [nickname, movimiento] = listaMovimientos[indice]
            for (let siguiente = indice + 1; siguiente < listaMovimientos.length; siguiente += 1) {
                const [otroNickname, otroMovimiento] = listaMovimientos[siguiente]
                const mismaDestinacion = this.mismaCelda(
                    movimiento.nuevaCabeza,
                    otroMovimiento.nuevaCabeza,
                )
                const chocanDeFrente = this.mismaCelda(
                    movimiento.nuevaCabeza,
                    otroMovimiento.serpiente.cuerpo[0],
                ) && this.mismaCelda(
                    otroMovimiento.nuevaCabeza,
                    movimiento.serpiente.cuerpo[0],
                )

                if (mismaDestinacion || chocanDeFrente) {
                    colisionadas.add(nickname)
                    colisionadas.add(otroNickname)
                }
            }
        }

        let huboNuevaColision
        do {
            huboNuevaColision = false
            for (const [nickname, movimiento] of movimientos) {
                if (colisionadas.has(nickname)) continue

                for (const [otroNickname, otraSerpiente] of Object.entries(this.serpientes)) {
                    if (otroNickname === nickname || otraSerpiente.eliminada) continue
                    if (!this.mismaCelda(movimiento.nuevaCabeza, otraSerpiente.cuerpo[0])) continue

                    const otroMovimiento = movimientos.get(otroNickname)
                    if (!otroMovimiento || colisionadas.has(otroNickname)) {
                        colisionadas.add(nickname)
                        huboNuevaColision = true
                        break
                    }
                }
            }
        } while (huboNuevaColision)

        let alimentosConsumidos = 0
        for (const [nickname, serpiente] of Object.entries(this.serpientes)) {
            if (serpiente.eliminada) continue

            if (colisionadas.has(nickname)) {
                const penalizacion = configuracionJuego.penalizacionColisionLargoSerpiente
                serpiente.cuerpo.splice(Math.max(0, serpiente.cuerpo.length - penalizacion), penalizacion)
                if (serpiente.cuerpo.length === 0) {
                    serpiente.eliminada = true
                } else {
                    serpiente.detenidaPorColision = true
                }
                continue
            }

            const movimiento = movimientos.get(nickname)
            if (!movimiento) continue

            const { nuevaCabeza } = movimiento
            const indiceAlimento = this.alimentos.findIndex(
                (alimento) => this.mismaCelda(alimento, nuevaCabeza),
            )
            const indiceVeneno = this.venenos.findIndex(
                (veneno) => this.mismaCelda(veneno, nuevaCabeza),
            )
            serpiente.cuerpo.unshift(nuevaCabeza)

            if (indiceAlimento >= 0) {
                this.alimentos.splice(indiceAlimento, 1)
                serpiente.alimentosComidos += 1
                alimentosConsumidos += 1
            } else {
                serpiente.cuerpo.pop()
            }

            if (indiceVeneno >= 0) {
                this.venenos.splice(indiceVeneno, 1)
                serpiente.venenosComidos += 1
                serpiente.cuerpo.splice(-configuracionJuego.veneno.penalizacionLargoSerpiente)
                serpiente.inmovilizadaHasta = instanteActual
                    + configuracionJuego.veneno.inmovilizacionSegundosSerpiente * 1000
                if (serpiente.cuerpo.length === 0) serpiente.eliminada = true
            }
        }

        if (alimentosConsumidos > 0) {
            const posicionesUsadas = this.obtenerPosicionesOcupadas()

            for (let indice = 0; indice < alimentosConsumidos; indice += 1) {
                const alimento = this.obtenerCeldaLibre(posicionesUsadas)
                if (!alimento) break
                this.alimentos.push(alimento)
            }
        }
    }

    /*
     * Entradas: configuración de aparición y cantidad máxima de venenos.
     * Salidas: reubica los venenos existentes y agrega uno si aún no se alcanzó el máximo.
     * Restricciones: serpientes, alimentos y otros venenos no pueden compartir celda.
     * Objetivo: actualizar los peligros de RF-16 en cada intervalo configurado.
     */
    actualizarVenenos(configuracionVeneno) {
        const posicionesUsadas = this.obtenerPosicionesOcupadas()

        for (const veneno of this.venenos) {
            posicionesUsadas.delete(this.claveCelda(veneno.fila, veneno.columna))
            const nuevaPosicion = this.obtenerCeldaLibre(posicionesUsadas, veneno)
            if (nuevaPosicion) {
                veneno.fila = nuevaPosicion.fila
                veneno.columna = nuevaPosicion.columna
            } else {
                posicionesUsadas.add(this.claveCelda(veneno.fila, veneno.columna))
            }
        }

        if (this.venenos.length < configuracionVeneno.cantidadMaxima) {
            const nuevoVeneno = this.obtenerCeldaLibre(posicionesUsadas)
            if (nuevoVeneno) this.venenos.push(nuevoVeneno)
        }
    }

    /*
     * Entradas: ninguna.
     * Salidas: true si al menos una serpiente sigue activa.
     * Restricciones: una serpiente eliminada o sin cuerpo no cuenta como activa.
     * Objetivo: permitir que el gestor termine partidas sin jugadores supervivientes.
     */
    haySerpientesVivas() {
        return Object.values(this.serpientes).some(
            (serpiente) => !serpiente.eliminada && serpiente.cuerpo.length > 0,
        )
    }

    /*
     * Entradas: ninguna.
     * Salidas: conjunto con las celdas ocupadas por cuerpos, alimentos y venenos.
     * Restricciones: las posiciones se codifican con claveCelda.
     * Objetivo: reutilizar la validación de celdas libres al reponer comida y veneno.
     */
    obtenerPosicionesOcupadas() {
        const posicionesUsadas = new Set()
        for (const serpiente of Object.values(this.serpientes)) {
            for (const celda of serpiente.cuerpo) {
                posicionesUsadas.add(this.claveCelda(celda.fila, celda.columna))
            }
        }
        for (const elemento of [...this.alimentos, ...this.venenos]) {
            posicionesUsadas.add(this.claveCelda(elemento.fila, elemento.columna))
        }
        return posicionesUsadas
    }

    /*
     * Entradas: dos celdas con fila y columna.
     * Salidas: true si ambas posiciones son iguales.
     * Restricciones: las celdas deben incluir coordenadas numéricas.
     * Objetivo: compartir la comparación de posiciones para colisiones y consumo.
     */
    mismaCelda(primeraCelda, segundaCelda) {
        return primeraCelda.fila === segundaCelda.fila
            && primeraCelda.columna === segundaCelda.columna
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
        if (!serpiente || serpiente.eliminada || !direcciones[direccion]) return false

        serpiente.direccion = direcciones[direccion]
        serpiente.detenidaPorColision = false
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
     * Salidas: objeto seguro con dimensiones, serpientes, estados, contadores y peligros.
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
                        venenosComidos: serpiente.venenosComidos,
                        detenidaPorColision: serpiente.detenidaPorColision,
                        inmovilizadaHasta: serpiente.inmovilizadaHasta,
                        eliminada: serpiente.eliminada,
                    },
                ]),
            ),
            alimentos: this.alimentos.map((celda) => ({ ...celda })),
            venenos: this.venenos.map((celda) => ({ ...celda })),
        }
    }
}
