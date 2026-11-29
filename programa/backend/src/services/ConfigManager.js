import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import validadorEntradas from '../utils/ValidadorEntradas.js'

const RUTA_CONFIGURACION = fileURLToPath(new URL('../config.json', import.meta.url))

export default class ConfigManager {
    /*
     * Entradas: Valor que se espera que sea un entero positivo y nombre de la
     *           propiedad de configuración que se está validando.
     * Salidas: Lanza un error si el valor no es un entero positivo.
     * Restricciones: Ninguna.
     * Objetivo: Interrumpir la carga de la configuración cuando un parámetro numérico no sea válido.
     */
    static verificarEnteroPositivo(valor, propiedad) {
        if (!validadorEntradas.esEnteroPositivo(valor)) {
            throw new Error(`"${propiedad}" debe ser un entero positivo.`)
        }
    }

    /*
     * Entradas: Objeto leído desde el archivo config.json.
     * Salidas: Lanza un error si la estructura o alguno de sus valores son inválidas.
     * Restricciones: Debe recibir un objeto con nickname, salaDeEspera, juego, colores y
     *                tematicas. Las secciones deben ser objetos y las listas deben ser arrays.
     * Objetivo: Validar toda la configuración antes de que el servidor la utilice.
     */
    static validarJSON(configuracion) {
        if (!validadorEntradas.esObjetoJSON(configuracion)) {
            throw new Error('La raíz de la configuración debe ser un objeto JSON válido.')
        }

        this.verificarSeccionesRequeridas(configuracion)
        this.verificarObjetosPrincipales(configuracion)
        this.verificarNicknameDisponible(configuracion.nickname)
        this.verificarSalaDeEspera(configuracion.salaDeEspera)
        this.verificarNumerosJuego(configuracion.juego)
        this.verificarColores(configuracion.colores)
        this.verificarCapacidadJugadores(configuracion.salaDeEspera, configuracion.colores)
        this.verificarTematicas(configuracion.tematicas)
        this.verificarBaseDatos(configuracion.baseDatos)
    }

    /*
     * Entradas: objeto de configuración baseDatos.
     * Salidas: lanza un error si los nombres están vacíos o el límite no es un entero positivo.
     * Restricciones: debe contener nombre, coleccionPartidas y limiteHistorial.
     * Objetivo: validar los parámetros de almacenamiento del historial de partidas.
     */
    static verificarBaseDatos(baseDatos) {
        for (const propiedad of ['nombre', 'coleccionPartidas']) {
            if (typeof baseDatos[propiedad] !== 'string' || baseDatos[propiedad].trim() === '') {
                throw new Error(`"baseDatos.${propiedad}" debe ser un texto no vacío.`)
            }
        }
        this.verificarEnteroPositivo(baseDatos.limiteHistorial, 'baseDatos.limiteHistorial')
    }

    /*
     * Entradas: objeto raíz de configuración.
     * Salidas: lanza un error si falta alguna sección requerida.
     * Restricciones: configuracion debe ser un objeto JSON.
     * Objetivo: comprobar que existan todas las secciones antes de validarlas.
     */
    static verificarSeccionesRequeridas(configuracion) {
        const seccionesRequeridas = ['nickname', 'salaDeEspera', 'juego', 'colores', 'tematicas', 'baseDatos']
        for (const seccion of seccionesRequeridas) {
            if (!(seccion in configuracion)) {
                throw new Error(`Falta la sección "${seccion}" en config.json.`)
            }
        }
    }

    /*
     * Entradas: objeto raíz de configuración.
     * Salidas: lanza un error si nickname, salaDeEspera o juego no son objetos JSON.
     * Restricciones: las secciones deben existir y configuracion debe ser un objeto.
     * Objetivo: asegurar que las secciones con propiedades anidadas puedan consultarse.
     */
    static verificarObjetosPrincipales(configuracion) {
        for (const seccion of ['nickname', 'salaDeEspera', 'juego', 'baseDatos']) {
            if (!validadorEntradas.esObjetoJSON(configuracion[seccion])) {
                throw new Error(`La sección "${seccion}" debe ser un objeto JSON.`)
            }
        }
    }

    /*
     * Entradas: objeto de configuración nickname.
     * Salidas: lanza un error si los límites no son enteros positivos o la
     *          longitud mínima es mayor que la máxima.
     * Restricciones: el objeto debe contener longitudMinima y longitudMaxima.
     * Objetivo: validar los límites permitidos para el nickname.
     */
    static verificarNicknameDisponible(nickname) {
        this.verificarEnteroPositivo(nickname.longitudMinima, 'nickname.longitudMinima')
        this.verificarEnteroPositivo(nickname.longitudMaxima, 'nickname.longitudMaxima')
        if (nickname.longitudMinima > nickname.longitudMaxima) {
            throw new Error('nickname.longitudMinima no puede superar nickname.longitudMaxima.')
        }
    }

    /*
     * Entradas: objeto de configuración salaDeEspera.
     * Salidas: lanza un error si algún parámetro no es un entero positivo.
     * Restricciones: debe contener tiempoExpiracionSegundos, cantidadMinimaJugadores,
     *                cantidadMaximaJugadores y longitudCodigoPartida.
     * Objetivo: validar los parámetros de las partidas en espera.
     */
    static verificarSalaDeEspera(salaDeEspera) {
        this.verificarEnteroPositivo(salaDeEspera.tiempoExpiracionSegundos, 'salaDeEspera.tiempoExpiracionSegundos')
        this.verificarEnteroPositivo(salaDeEspera.cantidadMinimaJugadores, 'salaDeEspera.cantidadMinimaJugadores')
        this.verificarEnteroPositivo(salaDeEspera.cantidadMaximaJugadores, 'salaDeEspera.cantidadMaximaJugadores')
        this.verificarEnteroPositivo(salaDeEspera.longitudCodigoPartida, 'salaDeEspera.longitudCodigoPartida')

        if (salaDeEspera.cantidadMinimaJugadores > salaDeEspera.cantidadMaximaJugadores) {
            throw new Error('salaDeEspera.cantidadMinimaJugadores no puede superar salaDeEspera.cantidadMaximaJugadores.')
        }
    }

    /*
     * Entradas: configuración de sala de espera y lista de colores.
     * Salidas: lanza un error si el máximo configurado de jugadores excede la paleta disponible.
     * Restricciones: la cantidad máxima debe ser un entero positivo y los colores deben haberse validado previamente.
     * Objetivo: asegurar que cada jugador pueda recibir un color único.
     */
    static verificarCapacidadJugadores(salaDeEspera, colores) {
        if (salaDeEspera.cantidadMaximaJugadores > colores.length) {
            throw new Error('salaDeEspera.cantidadMaximaJugadores no puede superar la cantidad de colores disponibles.')
        }
    }

    /*
     * Entradas: objeto de configuración juego.
     * Salidas: lanza un error si algún parámetro de juego o veneno es inválido.
     * Restricciones: debe contener los parámetros numéricos del juego y una sección veneno que sea un objeto JSON.
     * Objetivo: validar los números que controlan el tablero y la partida.
     */
    static verificarNumerosJuego(juego) {
        this.verificarEnteroPositivo(juego.longitudInicialSerpiente, 'juego.longitudInicialSerpiente')
        this.verificarEnteroPositivo(juego.movimientosPorSegundo, 'juego.movimientosPorSegundo')
        this.verificarEnteroPositivo(juego.cuentaRegresivaSegundos, 'juego.cuentaRegresivaSegundos')
        this.verificarEnteroPositivo(juego.penalizacionColisionLargoSerpiente, 'juego.penalizacionColisionLargoSerpiente')
        this.verificarEnteroPositivo(juego.celdasPorJugador, 'juego.celdasPorJugador')

        if (!validadorEntradas.esObjetoJSON(juego.veneno)) {
            throw new Error('La sección "juego.veneno" debe ser un objeto JSON.')
        }
        this.verificarEnteroPositivo(juego.veneno.intervaloAparicionSegundos, 'juego.veneno.intervaloAparicionSegundos')
        this.verificarEnteroPositivo(juego.veneno.cantidadMaxima, 'juego.veneno.cantidadMaxima')
        this.verificarEnteroPositivo(juego.veneno.inmovilizacionSegundosSerpiente, 'juego.veneno.inmovilizacionSegundosSerpiente')
        this.verificarEnteroPositivo(juego.veneno.penalizacionLargoSerpiente, 'juego.veneno.penalizacionLargoSerpiente')
        this.verificarFruitMix(juego.fruitMix)
    }

    /*
     * Entradas: sección juego.fruitMix de la configuración.
     * Salidas: lanza un error si no hay colores de frutas válidos.
     * Restricciones: coloresFrutas debe ser una lista no vacía de colores hexadecimales de seis dígitos.
     * Objetivo: validar los colores que tendrán las frutas en la temática Fruit mix (RF-33).
     */
    static verificarFruitMix(fruitMix) {
        if (!validadorEntradas.esObjetoJSON(fruitMix)) {
            throw new Error('La sección "juego.fruitMix" debe ser un objeto JSON.')
        }
        const { coloresFrutas } = fruitMix
        if (!Array.isArray(coloresFrutas) || coloresFrutas.length === 0) {
            throw new Error('"juego.fruitMix.coloresFrutas" debe ser una lista con al menos un color.')
        }
        if (coloresFrutas.some((color) => typeof color !== 'string' || !/^#[\da-fA-F]{6}$/.test(color))) {
            throw new Error('Cada color de "juego.fruitMix.coloresFrutas" debe ser hexadecimal de seis dígitos.')
        }
    }

    /*
     * Entradas: nombre de una temática.
     * Salidas: true si corresponde a Fruit mix, sin distinguir mayúsculas, espacios ni tildes.
     * Restricciones: tematica debe ser un texto.
     * Objetivo: decidir si el tablero debe usar frutas de colores (RF-33).
     */
    static esTematicaFruitMix(tematica) {
        return typeof tematica === 'string' && this.normalizarNombreTematica(tematica).replace(/\s+/g, '') === 'fruitmix'
    }

    /*
     * Entradas: lista de colores configurados.
     * Salidas: lanza un error si hay menos de dos colores, formato incorrecto o duplicados.
     * Restricciones: cada elemento debe ser un color hexadecimal de seis dígitos.
     * Objetivo: asegurar que la paleta permita asignar colores únicos a los jugadores.
     */
    static verificarColores(colores) {
        if (!Array.isArray(colores) || colores.length < 2) {
            throw new Error('"colores" debe ser una lista con al menos dos colores.')
        }
        const coloresNoRepetidos = new Set()
        for (const color of colores) {
            if (typeof color !== 'string' || !/^#[\da-fA-F]{6}$/.test(color)) {
                throw new Error('Cada color debe ser un código hexadecimal de seis dígitos, por ejemplo #ff0000.')
            }
            coloresNoRepetidos.add(color.toLowerCase())
        }
        if (coloresNoRepetidos.size !== colores.length) {
            throw new Error('La lista "colores" no puede contener colores repetidos.')
        }
    }

    /*
     * Entradas: lista de temáticas habilitadas.
     * Salidas: lanza un error si la lista está vacía, contiene textos vacíos,
     *          nombres vacíos, duplicados o no incluye la temática estándar.
     * Restricciones: cada elemento debe ser un texto no vacío; "Estándar" se reconoce sin distinguir
     *                mayúsculas ni tildes, y las temáticas duplicadas se comparan del mismo modo.
     * Objetivo: validar las temáticas que el servidor permitirá seleccionar sin cambiar su escritura original.
     */
    static verificarTematicas(tematicas) {
        if (!Array.isArray(tematicas) || tematicas.length === 0) {
            throw new Error('"tematicas" debe ser una lista con al menos una temática válida.')
        }
        const tematicasNoRepetidas = new Set()
        for (const tematica of tematicas) {
            if (typeof tematica !== 'string' || tematica.trim() === '') {
                throw new Error('Cada temática debe ser un texto no vacío.')
            }
            tematicasNoRepetidas.add(this.normalizarNombreTematica(tematica))
        }
        if (!tematicasNoRepetidas.has('estandar')) {
            throw new Error('La lista "tematicas" debe incluir la temática Estándar.')
        }
        if (tematicasNoRepetidas.size !== tematicas.length) {
            throw new Error('La lista "tematicas" no puede contener temáticas repetidas.')
        }
    }

    /*
     * Entradas: nombre de temática no vacío.
     * Salidas: versión normalizada para comparar nombres sin distinguir mayúsculas ni tildes.
     * Restricciones: tematica debe ser un texto.
     * Objetivo: reconocer la temática estándar aunque se escriba, por ejemplo, como "Estándar".
     */
    static normalizarNombreTematica(tematica) {
        return tematica
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .trim()
            .toLowerCase()
    }

    /*
     * Entradas: Objeto, array o valor que se desea congelar.
     * Salidas: El mismo valor recibido, congelado recursivamente si es un objeto o array.
     * Restricciones: Ninguna.
     * Objetivo: Recorrer las propiedades de objetos y arrays para 'convertirlos en constantes',
     *           con el fin de evitar que la configuración validada cambie accidentalmente durante
     *           la ejecución del servidor.
     */
    static congelar(valor) {
        if (valor && typeof valor === 'object' && !Object.isFrozen(valor)) {
            Object.freeze(valor)
            for (const elemento of Object.values(valor)) {
                this.congelar(elemento)
            }
        }
        return valor
    }

    /*
     * Entradas: ruta opcional al archivo JSON de la configuración. Si se omite, se usa
     *           src/config.json.
     * Salidas: Objeto de configuración validado y congelado recursivamente.
     * Restricciones: El archivo debe existir, estar codificado en UTF-8 y contener JSON que
     *                cumpla la estructura validada por validarJSON.
     * Objetivo: Leer la configuración del servidor una vez y entregarlo de forma segura
     *           para su uso durante la ejecución.
     */
    static cargar(rutaConfiguracion = RUTA_CONFIGURACION) {
        let configuracion
        try {
            configuracion = JSON.parse(readFileSync(rutaConfiguracion, 'utf8'))
        } catch (error) {
            throw new Error(`No se pudo leer o interpretar config.json (${error.message}).`, { cause: error })
        }
        this.validarJSON(configuracion)
        return this.congelar(configuracion)
    }
}
