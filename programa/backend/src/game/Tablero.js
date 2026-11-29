import { randomInt } from 'node:crypto'

const DIRECCIONES = {
    arriba: { fila: -1, columna: 0 },
    abajo: { fila: 1, columna: 0 },
    izquierda: { fila: 0, columna: -1 },
    derecha: { fila: 0, columna: 1 },
}
const MAXIMO_DIRECCIONES_PENDIENTES = 3

export default class Tablero {
    tamano
    celdasPorJugador
    serpientes
    alimentos
    venenos
    coloresFrutas

    /*
     * Entradas: cantidad de jugadores, mapa de colores por nickname, celdas por jugador y colores de frutas (vacío si no es Fruit mix).
     * Salidas: tablero cuadrado de (celdasPorJugador·n) x (celdasPorJugador·n) con serpientes y un alimento por jugador.
     * Restricciones: cantidadJugadores debe ser positiva y el mapa debe incluir los participantes.
     * Objetivo: representar el estado autoritativo centralizado para RF-10 a RF-16 y RF-33.
     */
    constructor(cantidadJugadores, jugadores, celdasPorJugador, coloresFrutas = []) {
        this.celdasPorJugador = celdasPorJugador
        this.tamano = celdasPorJugador * cantidadJugadores
        this.serpientes = {}
        this.alimentos = []
        this.venenos = []
        this.coloresFrutas = coloresFrutas

        const posicionesUsadas = new Set()
        for (const nickname of Object.keys(jugadores)) {
            const celda = this.obtenerCeldaLibre(posicionesUsadas)
            const direccionesValidas = Object.values(DIRECCIONES).filter((direccion) => (
                celda.fila + direccion.fila >= 0
                && celda.fila + direccion.fila < this.tamano
                && celda.columna + direccion.columna >= 0
                && celda.columna + direccion.columna < this.tamano
            ))

            this.serpientes[nickname] = {
                color: jugadores[nickname]?.color || null,
                cuerpo: [celda],
                coloresCuerpo: [null],
                direccion: direccionesValidas[randomInt(direccionesValidas.length)],
                direccionesPendientes: [],
                alimentosComidos: 0,
                venenosComidos: 0,
                detenidaPorColision: false,
                inmovilizadaHasta: null,
                eliminada: false,
            }
        }

        for (let indice = 0; indice < Object.keys(jugadores).length; indice += 1) {
            this.alimentos.push(this.crearAlimento(posicionesUsadas))
        }
    }

    /*
     * Entradas: conjunto de celdas ocupadas.
     * Salidas: alimento { fila, columna, color } en una celda libre, o null si no hay espacio.
     * Restricciones: color es null fuera de la temática Fruit mix.
     * Objetivo: crear comida normal o frutas de colores aleatorios (RF-33).
     */
    crearAlimento(posicionesUsadas) {
        const celda = this.obtenerCeldaLibre(posicionesUsadas)
        if (!celda) return null
        const color = this.coloresFrutas.length > 0
            ? this.coloresFrutas[randomInt(this.coloresFrutas.length)]
            : null
        return { ...celda, color }
    }

    /*
     * Entradas: serpiente cuyo cuerpo pudo cambiar de largo.
     * Salidas: recorta coloresCuerpo para que no tenga más elementos que el cuerpo.
     * Restricciones: coloresCuerpo[0] corresponde a la cabeza.
     * Objetivo: evitar que reaparezcan colores de celdas que se perdieron por choques o veneno.
     */
    ajustarColoresCuerpo(serpiente) {
        if (serpiente.coloresCuerpo.length > serpiente.cuerpo.length) {
            serpiente.coloresCuerpo.length = serpiente.cuerpo.length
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
     * Salidas: lista de eventos { tipo, nickname, contra } de colisiones y venenos ocurridos en el movimiento.
     * Restricciones: los movimientos y colisiones se resuelven desde las posiciones previas al tick.
     * Objetivo: aplicar RF-13 a RF-16 de forma autoritativa en el servidor.
     */
    avanzar(configuracionJuego) {
        const movimientos = new Map()
        const colisionadas = new Map()
        const eventos = []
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

            if (serpiente.direccionesPendientes.length > 0) {
                serpiente.direccion = serpiente.direccionesPendientes.shift()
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
                this.registrarColision(colisionadas, nickname, 'borde')
                continue
            }

            movimientos.set(nickname, { serpiente, nuevaCabeza })
        }

        for (const [nickname, movimiento] of movimientos) {
            const { nuevaCabeza } = movimiento
            const cuerpoPropio = this.serpientes[nickname].cuerpo.slice(1)
            if (cuerpoPropio.some((celda) => this.mismaCelda(celda, nuevaCabeza))) {
                this.registrarColision(colisionadas, nickname, 'sí misma')
            }

            for (const [otroNickname, otraSerpiente] of Object.entries(this.serpientes)) {
                if (otroNickname === nickname || otraSerpiente.eliminada) continue
                const cuerpoOtro = otraSerpiente.cuerpo.slice(1)
                if (cuerpoOtro.some((celda) => this.mismaCelda(celda, nuevaCabeza))) {
                    this.registrarColision(colisionadas, nickname, otroNickname)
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
                    this.registrarColision(colisionadas, nickname, otroNickname)
                    this.registrarColision(colisionadas, otroNickname, nickname)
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
                        this.registrarColision(colisionadas, nickname, otroNickname)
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
                eventos.push({ tipo: 'colision', nickname, contra: colisionadas.get(nickname) })
                const penalizacion = configuracionJuego.penalizacionColisionLargoSerpiente
                serpiente.cuerpo.splice(Math.max(0, serpiente.cuerpo.length - penalizacion), penalizacion)
                this.ajustarColoresCuerpo(serpiente)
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
                const [alimentoComido] = this.alimentos.splice(indiceAlimento, 1)
                serpiente.coloresCuerpo.push(alimentoComido.color || null)
                serpiente.alimentosComidos += 1
                alimentosConsumidos += 1
            } else {
                serpiente.cuerpo.pop()
            }

            if (indiceVeneno >= 0) {
                this.venenos.splice(indiceVeneno, 1)
                serpiente.venenosComidos += 1
                eventos.push({ tipo: 'veneno', nickname })
                serpiente.cuerpo.splice(-configuracionJuego.veneno.penalizacionLargoSerpiente)
                this.ajustarColoresCuerpo(serpiente)
                serpiente.inmovilizadaHasta = instanteActual
                    + configuracionJuego.veneno.inmovilizacionSegundosSerpiente * 1000
                if (serpiente.cuerpo.length === 0) serpiente.eliminada = true
            }
        }

        if (alimentosConsumidos > 0) {
            const posicionesUsadas = this.obtenerPosicionesOcupadas()

            for (let indice = 0; indice < alimentosConsumidos; indice += 1) {
                const alimento = this.crearAlimento(posicionesUsadas)
                if (!alimento) break
                this.alimentos.push(alimento)
            }
        }

        return eventos
    }

    /*
     * Entradas: mapa de colisiones del movimiento, nickname que chocó y contra qué chocó.
     * Salidas: registra la colisión si ese nickname aún no tenía una.
     * Restricciones: contra es 'borde', 'sí misma' o el nickname de otra serpiente.
     * Objetivo: conservar la primera causa de cada choque para informar quién chocó.
     */
    registrarColision(colisionadas, nickname, contra) {
        if (!colisionadas.has(nickname)) colisionadas.set(nickname, contra)
    }

    /*
     * Entradas: nickname del jugador que abandonó la partida.
     * Salidas: elimina su serpiente del tablero; false si no existe.
     * Restricciones: el jugador debe pertenecer al tablero.
     * Objetivo: liberar el espacio y dejar de mover la serpiente de quien se fue o se desconectó.
     */
    abandonarJugador(nickname) {
        const serpiente = this.serpientes[nickname]
        if (!serpiente) return false

        serpiente.eliminada = true
        serpiente.abandono = true
        serpiente.cuerpo = []
        serpiente.coloresCuerpo = []
        return true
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
     * Salidas: 'aceptada' si se encoló o reanudó, 'ignorada' si es repetida, opuesta o la cola está llena; null si no es válida.
     * Restricciones: solo se aceptan movimientos cardinales; nunca se permite girar hacia el propio cuello.
     * Objetivo: encolar los giros para que ninguna pulsación rápida se pierda entre movimientos.
     */
    cambiarDireccion(nickname, direccion) {
        const serpiente = this.serpientes[nickname]
        const nuevaDireccion = DIRECCIONES[direccion]
        if (!serpiente || serpiente.eliminada || !nuevaDireccion) return null

        const tieneCuello = serpiente.cuerpo.length > 1
        if (serpiente.detenidaPorColision) {
            if (tieneCuello && this.sonOpuestas(nuevaDireccion, this.obtenerDireccionMovimiento(serpiente))) {
                return 'ignorada'
            }
            serpiente.direccion = nuevaDireccion
            serpiente.direccionesPendientes = []
            serpiente.detenidaPorColision = false
            return 'aceptada'
        }

        const referencia = serpiente.direccionesPendientes.at(-1)
            || (tieneCuello ? this.obtenerDireccionMovimiento(serpiente) : serpiente.direccion)
        if (
            serpiente.direccionesPendientes.length >= MAXIMO_DIRECCIONES_PENDIENTES
            || this.mismaCelda(nuevaDireccion, referencia)
            || (tieneCuello && this.sonOpuestas(nuevaDireccion, referencia))
        ) {
            return 'ignorada'
        }

        serpiente.direccionesPendientes.push(nuevaDireccion)
        return 'aceptada'
    }

    /*
     * Entradas: serpiente con al menos dos celdas.
     * Salidas: vector { fila, columna } del último paso que dio la cabeza.
     * Restricciones: cuerpo[0] y cuerpo[1] deben ser celdas adyacentes.
     * Objetivo: conocer hacia dónde se movió realmente la serpiente para no girar contra su cuello.
     */
    obtenerDireccionMovimiento(serpiente) {
        return {
            fila: serpiente.cuerpo[0].fila - serpiente.cuerpo[1].fila,
            columna: serpiente.cuerpo[0].columna - serpiente.cuerpo[1].columna,
        }
    }

    /*
     * Entradas: dos vectores de dirección.
     * Salidas: true si apuntan en sentidos contrarios.
     * Restricciones: los vectores deben ser cardinales.
     * Objetivo: descartar giros de 180 grados.
     */
    sonOpuestas(primeraDireccion, segundaDireccion) {
        return primeraDireccion.fila === -segundaDireccion.fila
            && primeraDireccion.columna === -segundaDireccion.columna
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
                        coloresCuerpo: [...serpiente.coloresCuerpo],
                        direccion: { ...serpiente.direccion },
                        direccionesPendientes: serpiente.direccionesPendientes.map((paso) => ({ ...paso })),
                        alimentosComidos: serpiente.alimentosComidos,
                        venenosComidos: serpiente.venenosComidos,
                        detenidaPorColision: serpiente.detenidaPorColision,
                        inmovilizadaHasta: serpiente.inmovilizadaHasta,
                        eliminada: serpiente.eliminada,
                        abandono: Boolean(serpiente.abandono),
                    },
                ]),
            ),
            alimentos: this.alimentos.map((celda) => ({ ...celda })),
            venenos: this.venenos.map((celda) => ({ ...celda })),
        }
    }
}
