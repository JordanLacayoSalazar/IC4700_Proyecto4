# socket/

Contiene toda la lógica de comunicación bidireccional en tiempo real de la aplicación utilizando Socket.IO.


`SocketClient.js` crea y administra la conexión compartida de Socket.IO.

`SocketProvider.jsx` escucha el estado de conexión durante la vida de la aplicación y lo comparte mediante `useSocket`.
