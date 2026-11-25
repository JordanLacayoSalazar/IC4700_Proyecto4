export default class ValidadorEntradas {
    /*
     * Entradas: dato que se desea comprobar.
     * Salidas: true si el dato es un objeto JSON; false en caso contrario.
     * Restricciones: se aceptan objetos simples no nulos, pero no arrays ni
     *                instancias de clases. No depende de archivos ni otras clases.
     * Objetivo: comprobar que un dato tenga la forma de un objeto JSON.
     */
    static esObjetoJSON(valor) {
        return valor !== null &&
            typeof valor === 'object' &&
            !Array.isArray(valor) &&
            // Verifica que sea un objeto común de JavaScript, con prototipo estándar o sin prototipo.
            (Object.getPrototypeOf(valor) === Object.prototype || Object.getPrototypeOf(valor) === null)
        // El prototipo es el objeto del que el objeto que estamos verificando hereda propiedades y métodos.
    }

    /*
     * Entradas: dato que se desea comprobar.
     * Salidas: true si el valor es un entero mayor que cero; false en caso contrario.
     * Restricciones: ninguna.
     * Objetivo: validar enteros positivos.
     */
    static esEnteroPositivo(valor) {
        return Number.isInteger(valor) && valor > 0
    }

    /*
     * Entradas: valor numérico que se desea comprobar.
     * Salidas: true si el número tiene como máximo un decimal; false en caso contrario.
     * Restricciones: valor debe ser un número finito de JavaScript.
     * Objetivo: validar duraciones expresadas en incrementos de una décima de minuto.
     */
    static esNumeroConMaximoUnDecimal(valor) {
        return typeof valor === 'number' &&
            Number.isFinite(valor) &&
            Number.isInteger(valor * 10)
    }
}
