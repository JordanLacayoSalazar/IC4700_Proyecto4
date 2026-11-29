# services/

Se encarga de coordinar las operaciones de la aplicación. Los archivos contienen clases de un objetivo específico y usan las clases y funcionalidades definidas en otras carpetas (p. ej: game, models, etc.) para ejecutar la lógica.

Aquí se crea la respuesta que se enviará al frontend mediante los controladores (carpeta controllers).

## ConfigManager

El servidor carga y valida `config.json` al arrancar mediante la clase `ConfigManager`. Si el archivo no existe, no es JSON válido o contiene valores inválidos, el servidor muestra un error y no inicia.

| Propiedad | Uso  |
| --- | --- |
| `nickname.longitudMinima`, `nickname.longitudMaxima` | Límites de longitud para el nickname (relacionado con RF-02 y RF-23). |
| `salaDeEspera.tiempoExpiracionSegundos` | Tiempo antes de cancelar una sala de espera sin iniciar (relacionado con RF-06). |
| `salaDeEspera.cantidadMinimaJugadores` | Mínimo de participantes para crear una partida (relacionado con RF-04). |
| `salaDeEspera.cantidadMaximaJugadores` | Máximo de participantes por partida; no puede superar la cantidad de colores disponibles (relacionado con RF-04). |
| `salaDeEspera.longitudCodigoPartida` | Longitud del código de identificación de partida (relacionado con RF-05). |
| `juego.movimientosPorSegundo` | Número de movimientos que avanza la serpiente por segundo. Es su velocidad. (relacionado con RF-13). |
| `juego.cuentaRegresivaSegundos` | Cuenta regresiva antes de jugar (relacionado con RF-12). |
| `juego.penalizacionColisionLargoSerpiente` | Unidades de tamaño que una serpiente pierde por colisión (relacionado con RF-15). |
| `juego.longitudInicialSerpiente` | Longitud inicial de cada serpiente (relacionado con RF-11). |
| `juego.celdasPorJugador` | Factor para calcular el tamaño del tablero (relacionado con RF-10). |
| `juego.veneno.*` | Intervalo, límite, inmovilización y reducción por veneno (relacionado con RF-16). |
| `colores` | Paleta disponible para las serpientes (relacionado con RF-08). |
| `juego.fruitMix.coloresFrutas` | Colores posibles de las frutas en la temática Fruit mix; cada fruta comida agrega una celda de su color (relacionado con RF-33). |
| `tematicas` | Temáticas permitidas. `Estándar` es requerido. `Fruit mix` es adicional (relacionado con RF-33). |

## NicknameManager

Valida, consulta, reserva y libera nicknames usando identificadores de socket. Mantiene las reservas en memoria. `NicknameController` se encarga de conectar los eventos (mensajes con nombre) con el servicio.

## PartidaManager

Coordina el estado autoritativo de cada partida, los intervalos de movimiento y la publicación del
tablero. En partidas por tiempo calcula y comparte el tiempo restante; en partidas por largo comparte
el largo meta. Sus instantáneas incluyen también colores y contadores de comida y veneno por jugador
(RF-17/RF-18). Después de cada movimiento revisa la expiración del tiempo, el largo meta y la
eliminación de serpientes. Al terminar guarda y distribuye el motivo, ganadores y clasificación
ordenada por largo final, incluyendo los puestos empatados (RF-19/RF-20).
