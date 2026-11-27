# game/

Contiene las clases encargadas de implementar las mecánicas, reglas y lógica general del juego.

## Tablero

Representa el área cuadrada de juego de una partida. Su tamaño se calcula como `11 × cantidadJugadores`
en filas y columnas, según RF-10. Genera serpientes de longitud inicial uno y un alimento por jugador
en celdas aleatorias libres, según RF-11. El servidor conserva las posiciones y direcciones; las
instantáneas serializadas incluyen serpientes y alimentos para dibujar el estado actual en el canvas.

El movimiento se habilita cuando todos confirman que están listos con `U`. Al finalizar la cuenta
regresiva configurada, el servidor avanza cada serpiente a la frecuencia `juego.movimientosPorSegundo`
de `config.json` (RF-12/RF-13). Cada tick agrega la nueva cabeza al frente de la lista de celdas y
quita la última, conservando el largo y siguiendo el trayecto de la cabeza. El servidor emite el
tablero actualizado a todos los participantes. Si una cabeza alcanza un alimento, conserva la cola
en ese movimiento, aumenta el largo y el contador individual, y se genera comida nueva al azar en
una celda libre (RF-14).
