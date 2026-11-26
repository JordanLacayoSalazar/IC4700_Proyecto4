# game/

Contiene las clases encargadas de implementar las mecánicas, reglas y lógica general del juego.

## Tablero

Representa el área cuadrada de juego de una partida. Su tamaño se calcula como `11 × cantidadJugadores`
en filas y columnas, según RF-10. Genera posiciones iniciales aleatorias distintas para las serpientes
y serializa el estado mínimo necesario para que el cliente pueda dibujar el tablero en un canvas.
