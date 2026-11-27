# components/

Contiene componentes reutilizables JSX que se utilizan en diferentes partes de la interfaz gráfica.

## TableroJuego

Dibuja en un `canvas` el tablero cuadrado recibido desde el servidor y ajusta su resolución al
tamaño visible del contenedor. Muestra las serpientes y los alimentos iniciales, permite que el
jugador confirme que está listo con `U` y presenta la cuenta regresiva compartida por el servidor.
Las flechas solo envían cambios de dirección cuando el estado recibido indica que la partida inició.
