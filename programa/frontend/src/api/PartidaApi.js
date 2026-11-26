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
   * Entradas: código de la partida.
   * Salidas: promesa con el resultado de la solicitud.
   * Restricciones: requiere nickname reservado y que el backend reciba el evento 'partida:unirse'.
   * Objetivo: solicitar al servidor unirse a la sala; el color se elige después, en la sala de espera.
   */
  static unirseAPartida(codigoPartida) {
    return this.emitirConRespuesta('partida:unirse', { codigoPartida })
  }

  /*
   * Entradas: código de la partida y color elegido por un jugador que ya está en la sala.
   * Salidas: promesa con el resultado y el estado actualizado de la partida.
   * Restricciones: requiere nickname reservado y que el jugador pertenezca a la sala.
   * Objetivo: reservar un color disponible para la serpiente del jugador.
   */
  static seleccionarColor(codigoPartida, color) {
    return this.emitirConRespuesta('partida:color:seleccionar', { codigoPartida, color })
  }

  /*
   * Entradas: código de la partida que se encuentra completa.
   * Salidas: promesa con el tablero generado por el servidor.
   * Restricciones: todos los jugadores deben pertenecer a la sala y tener un color seleccionado.
   * Objetivo: solicitar la carga centralizada del tablero para implementar RF-09 y RF-10.
   */
  static entrarAPartida(codigoPartida) {
    return this.emitirConRespuesta('partida:entrar', { codigoPartida })
  }

  /*
   * Entradas: función que procesará el tablero compartido.
   * Salidas: registra la escucha del evento de carga del juego.
   * Restricciones: listener debe ser una función.
   * Objetivo: permitir que todos los participantes cambien simultáneamente a la vista del tablero.
   */
  static escucharCargaJuego(listener) {
    SocketClient.escucharEvento('partida:juego:cargada', listener)
  }

  /*
   * Entradas: listener registrado previamente.
   * Salidas: elimina la escucha del evento de carga del juego.
   * Restricciones: listener debe ser la misma referencia usada al registrarlo.
   * Objetivo: evitar actualizar componentes que ya no estén montados.
   */
  static dejarDeEscucharCargaJuego(listener) {
    SocketClient.apagarEscuchaEvento('partida:juego:cargada', listener)
  }

  /*
   * Entradas: función que procesará el aviso de una partida cancelada.
   * Salidas: registra la función para escuchar cancelaciones Socket.IO.
   * Restricciones: listener debe ser una función.
   * Objetivo: informar a la pantalla de sala cuando el servidor cancela una partida por expiración.
   */
  static escucharCancelacionPartida(listener) {
    SocketClient.escucharEvento('partida:sala:cancelada', listener)
  }

  /*
   * Entradas: listener registrado previamente.
   * Salidas: elimina esa función de escucha.
   * Restricciones: listener debe ser la misma referencia usada al suscribirse.
   * Objetivo: evitar mantener un listener de cancelación después de salir de la sala.
   */
  static dejarDeEscucharCancelacionPartida(listener) {
    SocketClient.apagarEscuchaEvento('partida:sala:cancelada', listener)
  }

  /*
   * Entradas: función que procesará el estado actualizado de una sala.
   * Salidas: registra la función para escuchar cambios de jugadores y colores.
   * Restricciones: listener debe ser una función.
   * Objetivo: mantener actualizada la sala de espera sin cambiar la suscripción a la lista general.
   */
  static escucharActualizacionSala(listener) {
    SocketClient.escucharEvento('partida:sala:actualizada', listener)
  }

  /*
   * Entradas: listener registrado previamente.
   * Salidas: elimina esa función de escucha.
   * Restricciones: listener debe ser la misma referencia usada al suscribirse.
   * Objetivo: retirar las actualizaciones de sala al desmontar su pantalla.
   */
  static dejarDeEscucharActualizacionSala(listener) {
    SocketClient.apagarEscuchaEvento('partida:sala:actualizada', listener)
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
