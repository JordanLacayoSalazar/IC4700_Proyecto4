export default class Utilidades {
    /*
     * Entradas: ninguna.
     * Salidas: desenfoca el elemento activo si es un elemento HTML.
     * Restricciones: debe ejecutarse en el navegador, donde existen document y HTMLElement.
     * Objetivo: evitar que un elemento del fondo conserve el foco cuando se abre un diálogo modal.
     */
    static quitarFocoActivo() {
        const elementoActivo = document.activeElement

        if (elementoActivo instanceof HTMLElement) {
            elementoActivo.blur()
        }
    }
}
