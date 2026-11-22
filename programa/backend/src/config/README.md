# config/

Contiene los archivos encargados de las configuraciones necesarias para el funcionamiento de la aplicación.

El servidor carga y valida `config.json` al arrancar mediante la clase `ConfigManager`. Si el archivo no existe, no es JSON válido o contiene valores inválidos, el servidor muestra un error y no inicia.

| Propiedad | Uso  |
| --- | --- |
| `nickname.longitudMinima`, `nickname.longitudMaxima` | Límites de longitud para el nickname (relacionado con RF-02 y RF-23). |
| `salaDeEspera.tiempoExpiracionSegundos` | Tiempo antes de cancelar una sala de espera sin iniciar (relacionado con RF-06). |
| `salaDeEspera.cantidadMinimaJugadores` | Mínimo de participantes para crear una partida (relacionado con RF-04). |
| `salaDeEspera.longitudCodigoPartida` | Longitud del código de identificación de partida (relacionado con RF-05). |
| `juego.movimientosPorSegundo` | Número de movimientos que avanza la serpiente por segundo. Es su velocidad. (relacionado con RF-13). |
| `juego.cuentaRegresivaSegundos` | Cuenta regresiva antes de jugar (relacionado con RF-12). |
| `juego.penalizacionColisionLargoSerpiente` | Unidades de tamaño que una serpiente pierde por colisión (relacionado con RF-15). |
| `juego.longitudInicialSerpiente` | Longitud inicial de cada serpiente (relacionado con RF-11). |
| `juego.celdasPorJugador` | Factor para calcular el tamaño del tablero (relacionado con RF-10). |
| `juego.veneno.*` | Intervalo, límite, inmovilización y reducción por veneno (relacionado con RF-16). |
| `colores` | Paleta disponible para las serpientes (relacionado con RF-08). |
| `tematicas` | Temáticas permitidas. `estandar` es requerido. `fruitMix` es adicional (relacionado con RF-33). |
