# api/

Contiene los módulos que conectan la interfaz con el backend.

## NicknameApi

Encapsula la conexión Socket.IO y ofrece operaciones para consultar la disponibilidad, reservar un nickname y observar el estado de conexión. El backend recibe los eventos en `NicknameController`, que delega las reglas y el estado a `NicknameManager`.
