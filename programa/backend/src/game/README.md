# game/

Contiene las clases encargadas de implementar las mecánicas, reglas y lógica general del juego.

## Tablero

Representa el área cuadrada de juego de una partida. Su tamaño se calcula como `11 × cantidadJugadores`
en filas y columnas, según RF-10. Genera serpientes de longitud inicial uno y un alimento por jugador
en celdas aleatorias libres, según RF-11. El servidor conserva las posiciones y direcciones; las
instantáneas serializadas incluyen serpientes y alimentos para dibujar el estado actual en el canvas.

El movimiento se habilita cuando todos confirman que están listos con `U`. Al finalizar la cuenta
regresiva configurada, el tablero avanza a la frecuencia definida en `config.json` (RF-12).
