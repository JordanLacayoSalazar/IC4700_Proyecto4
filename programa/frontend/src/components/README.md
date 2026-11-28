# components/

Contiene componentes reutilizables JSX que se utilizan en diferentes partes de la interfaz gráfica.

## TableroJuego

Dibuja en un `canvas` el tablero cuadrado recibido desde el servidor y ajusta su resolución al
tamaño visible del contenedor. Muestra las serpientes y los alimentos iniciales, permite que el
jugador confirme que está listo con `U` y presenta la cuenta regresiva compartida por el servidor.
Las flechas solo envían cambios de dirección cuando el estado recibido indica que la partida inició;
el cliente dibuja las posiciones que el servidor actualiza a la frecuencia configurada (RF-13).
También muestra el contador de alimentos consumidos por cada jugador y los alimentos nuevos
generados por el servidor (RF-14). Dibuja el veneno, identifica serpientes detenidas por choque,
inmovilizadas o eliminadas, y muestra el cierre de la partida cuando no quedan serpientes activas
(RF-15/RF-16). El panel lateral presenta el tiempo restante o largo meta, y por jugador su nombre,
color de serpiente, largo y cantidades de comida y veneno consumidos (RF-17/RF-18). Cuando termina
la partida presenta el ganador o empate y una tabla ordenada por largo final, junto con la temática
y el código de partida (RF-19/RF-20).
