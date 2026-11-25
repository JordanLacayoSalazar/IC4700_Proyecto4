# controllers/

Los controladores reciben solicitudes del frontend, delegan las reglas en los servicios y devuelven respuestas.

## NicknameController

Recibe los eventos Socket.IO `nickname:verificar`, `nickname:reservar` y `disconnect`. Llama a `NicknameManager` y devuelve al cliente los resultados mediante los acuses de Socket.IO. El controlador gestiona el transporte; el servicio conserva las reglas y las reservas.
