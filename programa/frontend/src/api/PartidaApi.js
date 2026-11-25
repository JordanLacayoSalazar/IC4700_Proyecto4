import SocketClient from '../socket/SocketClient.js'

export default class PartidaApi {
    /*
     * Entradas: ninguna.
     * Salidas: promesa con temáticas y límites para configurar una partida.
     * Restricciones: requiere una conexión activa y que el controlador escuche 'partida:opciones'.
     * Objetivo: solicitar al backend las opciones válidas.
     */
    static obtenerOpcionesCreacion() {
        return this.emitirConRespuesta('partida:opciones')
    }

    /*
     * Entradas: configuración seleccionada para la nueva partida.
     * Salidas: promesa con la partida creada o un mensaje de validación.
     * Restricciones: requiere una conexión activa y que el controlador escuche 'partida:crear'.
     * Objetivo: enviar la configuración al backend para validarla y almacenar la partida en memoria.
     */
    static crearPartida(datosPartida) {
        return this.emitirConRespuesta('partida:crear', datosPartida)
    }

  /*
   * Entradas: código de la partida a la que se unirá el usuario.
   * Salidas: promesa con el resultado de la solicitud.
   * Restricciones: requiere nickname reservado y que el backend reciba el evento 'partida:unirse'.
   * Objetivo: solicitar al servidor unirse a una partida disponible.
   */
  static unirseAPartida(codigoPartida) {
    return this.emitirConRespuesta('partida:unirse', codigoPartida)
  }

  /*
   * Entradas: ninguna.
   * Salidas: promesa con la confirmación de que el jugador salió de las salas en espera.
   * Restricciones: requiere conexión activa y nickname reservado.
   * Objetivo: liberar el cupo de la sala al abandonar esta pantalla sin liberar el nickname.
   */
  static salirDePartidasEnEspera() {
    return this.emitirConRespuesta('partida:espera:salir')
  }

  /*
   * Entradas: código de la partida de la que se retira el jugador.
   * Salidas: promesa con el resultado y si la sala se eliminó al quedar vacía.
   * Restricciones: requiere nickname reservado y que el backend reciba 'partida:sala:salir'.
   * Objetivo: salir de una sala concreta y liberar el cupo sin cerrar la sesión del nickname.
   */
  static salirDeSalaEspera(codigoPartida) {
    return this.emitirConRespuesta('partida:sala:salir', codigoPartida)
  }

    /*
     * Entradas: función que recibirá las listas actualizadas por el servidor.
     * Salidas: promesa con la lista inicial o un error de conexión/autenticación.
     * Restricciones: requiere nickname reservado y listener debe ser una función.
     * Objetivo: suscribirse a los cambios de las partidas por iniciar y obtener la lista vigente.
     */
    static suscribirListaPartidas(listener) {
        SocketClient.escucharEvento('partida:lista:actualizada', listener)
        return this.emitirConRespuesta('partida:lista:solicitar')
    }

    /*
     * Entradas: listener registrado por suscribirListaPartidas.
     * Salidas: retira la escucha local y solicita salir de la sala Socket.IO en el servidor.
     * Restricciones: debe recibir la misma función usada al suscribirse.
     * Objetivo: detener las actualizaciones al salir de la pantalla de partidas disponibles.
     */
    static desuscribirListaPartidas(listener) {
        SocketClient.apagarEscuchaEvento('partida:lista:actualizada', listener)
        SocketClient.emitirSinRespuesta('partida:lista:dejar')
    }

    /*
     * Entradas: nombre del evento y, opcionalmente, datos enviados al servidor.
     * Salidas: promesa con el acuse del servidor o un objeto de error de conexión.
     * Restricciones: el evento debe responder mediante el acuse de Socket.IO.
     * Objetivo: centralizar solicitudes de partidas a través del API del frontend.
     */
    static emitirConRespuesta(evento, datos) {
        return SocketClient.emitirConRespuesta(evento, datos, {
            sinConexion: 'No hay conexión con el servidor.',
            sinRespuesta: 'El servidor no respondió. Inténtalo de nuevo.',
        })
    }
}
