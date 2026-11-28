# controllers/

Los controladores reciben solicitudes del frontend, delegan las reglas en los servicios y devuelven respuestas.

## NicknameController

Recibe los eventos Socket.IO `nickname:verificar`, `nickname:reservar` y `disconnect`. Llama a `NicknameManager` y devuelve al cliente los resultados mediante los acuses de Socket.IO. El controlador gestiona el transporte; el servicio conserva las reglas y las reservas.

## PartidaController

Administra los eventos `partida:crear`, `partida:unirse`, `partida:color:seleccionar`,
`partida:sala:salir`, `partida:entrar` y las suscripciones a partidas disponibles. El evento
`partida:entrar` delega la creación del tablero en `PartidaManager` y comparte el tablero generado
mediante `partida:juego:cargada` a todos los sockets que pertenecen a la sala.

`partida:juego:listo` registra la confirmación de cada jugador; `PartidaManager` inicia la cuenta
regresiva solo cuando todos están listos. `partida:juego:direccion` delega los controles y el servicio
ignora las flechas antes del inicio. Los cambios de preparación y movimiento se comparten por
`partida:juego:estado`, que también distribuye objetivo y tiempo restante, estadísticas de jugadores,
colisiones, eliminaciones y actualizaciones de veneno. Al finalizar, el mismo evento comunica el
resultado definitivo con ganadores y jugadores ordenados por largo final (RF-19/RF-20).
