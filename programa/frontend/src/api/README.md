# api/

Contiene los módulos que conectan la interfaz con el backend.

## NicknameApi

Encapsula la conexión Socket.IO y ofrece operaciones para consultar la disponibilidad, reservar un nickname y observar el estado de conexión. El backend recibe los eventos en `NicknameController`, que delega las reglas y el estado a `NicknameManager`.

## PartidaApi

Proporciona operaciones de creación, unión, selección de color y entrada al juego. Los eventos
`partida:entrar` y `partida:juego:cargada` coordinan RF-09 y RF-10 entre el lobby y el tablero.
`partida:juego:listo`, `partida:juego:direccion` y `partida:juego:estado` exponen la preparación,
el control y la sincronización de inicio y movimiento de RF-12.
