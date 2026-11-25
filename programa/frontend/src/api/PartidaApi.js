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
