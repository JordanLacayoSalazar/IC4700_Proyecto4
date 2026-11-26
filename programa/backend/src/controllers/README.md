# controllers/

Los controladores reciben solicitudes del frontend, delegan las reglas en los servicios y devuelven respuestas.

## NicknameController

Recibe los eventos Socket.IO `nickname:verificar`, `nickname:reservar` y `disconnect`. Llama a `NicknameManager` y devuelve al cliente los resultados mediante los acuses de Socket.IO. El controlador gestiona el transporte; el servicio conserva las reglas y las reservas.

## PartidaController

Administra los eventos `partida:crear`, `partida:unirse`, `partida:color:seleccionar`,
`partida:sala:salir`, `partida:entrar` y las suscripciones a partidas disponibles. El evento
`partida:entrar` delega la creación del tablero en `PartidaManager` y comparte el tablero generado
mediante `partida:juego:cargada` a todos los sockets que pertenecen a la sala.
