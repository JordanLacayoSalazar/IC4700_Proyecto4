# api/

Contiene los módulos que conectan la interfaz con el backend.

## NicknameApi

Encapsula la conexión Socket.IO y ofrece operaciones para consultar la disponibilidad, reservar un nickname y observar el estado de conexión. El backend recibe los eventos en `NicknameController`, que delega las reglas y el estado a `NicknameManager`.

## PartidaApi

Proporciona operaciones de creación, unión, selección de color y entrada al juego. Los eventos
`partida:entrar` y `partida:juego:cargada` coordinan RF-09 y RF-10 entre el lobby y el tablero.
`partida:juego:listo`, `partida:juego:direccion` y `partida:juego:estado` exponen la preparación,
el control y la sincronización de inicio de RF-12, además de los movimientos autoritativos de RF-13.
Las actualizaciones del tablero incluyen alimentos nuevos y contadores de consumo para RF-14.
El estado Socket.IO también incluye colisiones, eliminaciones, inmovilización y posiciones del veneno
para RF-15 y RF-16.
Cada actualización entrega el objetivo/tiempo restante y los datos de identificación y consumo de
cada jugador para RF-17 y RF-18.
