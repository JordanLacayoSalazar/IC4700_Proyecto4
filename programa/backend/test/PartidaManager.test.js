import assert from 'node:assert/strict'
import test from 'node:test'
import PartidaManager from '../src/services/PartidaManager.js'

function crearGestor() {
    return new PartidaManager({
        juego: {
            movimientosPorSegundo: 3,
            cuentaRegresivaSegundos: 3,
            penalizacionColisionLargoSerpiente: 2,
            celdasPorJugador: 11,
            veneno: {
                intervaloAparicionSegundos: 10,
                cantidadMaxima: 3,
                inmovilizacionSegundosSerpiente: 3,
                penalizacionLargoSerpiente: 1,
            },
        },
    })
}

function crearTablero(jugadores, avanzar = () => {}) {
    const serpientes = Object.fromEntries(
        Object.entries(jugadores).map(([nickname, datos]) => [
            nickname,
            {
                color: datos.color || '#ffffff',
                cuerpo: Array.from({ length: datos.largo }, () => ({})),
                eliminada: Boolean(datos.eliminada),
            },
        ]),
    )

    return {
        serpientes,
        avanzar: () => avanzar(serpientes),
        haySerpientesVivas: () => Object.values(serpientes)
            .some((serpiente) => !serpiente.eliminada && serpiente.cuerpo.length > 0),
        serializar: () => ({ serpientes }),
    }
}

function crearPartida({ tipoJuego, valorObjetivo, tablero, fechaFinJuego = null }) {
    return {
        codigo: 'ABC123',
        tematica: 'Estándar',
        tipoJuego,
        valorObjetivo,
        fechaFinJuego,
        estadoJuego: 'enCurso',
        jugadoresListos: new Set(),
        cantidadJugadores: Object.keys(tablero.serpientes).length,
        inicioEn: null,
        tablero,
        resultadoPartida: null,
    }
}

test('finaliza en modo largo y registra empate cuando varios alcanzan la meta en el mismo movimiento', () => {
    const gestor = crearGestor()
    const tablero = crearTablero(
        { Ana: { largo: 2 }, Beto: { largo: 2 } },
        (serpientes) => {
            serpientes.Ana.cuerpo.push({})
            serpientes.Beto.cuerpo.push({})
        },
    )
    const partida = crearPartida({ tipoJuego: 'largo', valorObjetivo: 3, tablero })
    let estadoPublicado
    gestor.partidas.set(partida.codigo, partida)
    gestor.registrarNotificadorEstadoJuego((_codigo, estado) => {
        estadoPublicado = estado
    })

    gestor.avanzarPartida(partida.codigo)

    assert.equal(partida.estadoJuego, 'terminada')
    assert.equal(partida.resultadoPartida.motivoFin, 'metaAlcanzada')
    assert.deepEqual(partida.resultadoPartida.ganadores, ['Ana', 'Beto'])
    assert.equal(partida.resultadoPartida.esEmpate, true)
    assert.deepEqual(partida.resultadoPartida.jugadores.map(({ puesto }) => puesto), [1, 1])
    assert.equal(estadoPublicado.resultadoPartida.codigo, 'ABC123')
})

test('finaliza al agotarse el tiempo y ordena el resultado por largo final', () => {
    const gestor = crearGestor()
    const tablero = crearTablero({
        Ana: { largo: 3 },
        Beto: { largo: 5 },
        Carlos: { largo: 2 },
    })
    const partida = crearPartida({
        tipoJuego: 'tiempo',
        valorObjetivo: 1,
        tablero,
        fechaFinJuego: Date.now() - 1,
    })
    gestor.partidas.set(partida.codigo, partida)

    gestor.avanzarPartida(partida.codigo)

    assert.equal(partida.estadoJuego, 'terminada')
    assert.equal(partida.resultadoPartida.motivoFin, 'tiempoAgotado')
    assert.deepEqual(partida.resultadoPartida.ganadores, ['Beto'])
    assert.deepEqual(
        partida.resultadoPartida.jugadores.map(({ nickname, puesto }) => [nickname, puesto]),
        [['Beto', 1], ['Ana', 2], ['Carlos', 3]],
    )
    assert.equal(partida.resultadoPartida.tematica, 'Estándar')
})

test('no finaliza una partida por tiempo antes de la fecha límite', () => {
    const gestor = crearGestor()
    const partida = crearPartida({
        tipoJuego: 'tiempo',
        valorObjetivo: 1,
        tablero: crearTablero({ Ana: { largo: 1 }, Beto: { largo: 1 } }),
        fechaFinJuego: Date.now() + 60_000,
    })
    gestor.partidas.set(partida.codigo, partida)

    gestor.avanzarPartida(partida.codigo)

    assert.equal(partida.estadoJuego, 'enCurso')
    assert.equal(partida.resultadoPartida, null)
})

test('mantiene el cierre por eliminación total y determina el ganador por largo final', () => {
    const gestor = crearGestor()
    const tablero = crearTablero({
        Ana: { largo: 0, eliminada: true },
        Beto: { largo: 2, eliminada: true },
    })
    const partida = crearPartida({ tipoJuego: 'largo', valorObjetivo: 5, tablero })
    gestor.partidas.set(partida.codigo, partida)

    gestor.avanzarPartida(partida.codigo)

    assert.equal(partida.estadoJuego, 'terminada')
    assert.equal(partida.resultadoPartida.motivoFin, 'serpientesEliminadas')
    assert.deepEqual(partida.resultadoPartida.ganadores, ['Beto'])
})
