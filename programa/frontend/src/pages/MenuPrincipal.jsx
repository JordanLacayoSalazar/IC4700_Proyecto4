import './styles/MenuPrincipal.css'

const opcionesMenu = [
  { numero: '01', titulo: 'Crear partida', descripcion: 'Configura una nueva partida.' },
  { numero: '02', titulo: 'Unirse a una partida', descripcion: 'Encuentra una sala disponible.' },
  { numero: '03', titulo: 'Ver ranking', descripcion: 'Consulta los resultados históricos.' },
]

function MenuPrincipal({ nickname }) {
  return (
    <main className="pagina-menu fondo-cuadriculado">
      <header className="barra-menu">
        <a className="marca-juego" href="/" aria-label="Snake en línea, inicio">
          <span className="marca-icono" aria-hidden="true">S</span>
          <span className="marca-texto">SNAKE<span>ONLINE</span></span>
        </a>
        <div className="usuario-menu"><span />{nickname}</div>
      </header>

      <section className="contenido-menu">
        <p className="etiqueta-menu">CENTRO DE JUEGO</p>
        <h1>Menú principal</h1>
        <p className="descripcion-menu">¿Qué te gustaría hacer?</p>

        <div className="opciones-menu">
          {opcionesMenu.map((opcion) => (
            <article className="tarjeta-menu" key={opcion.numero}>
              <span className="numero-menu">{opcion.numero}</span>
              <div>
                <h2>{opcion.titulo}</h2>
                <p>{opcion.descripcion}</p>
              </div>
              <span className="flecha-menu" aria-hidden="true">↗</span>
            </article>
          ))}
        </div>
      </section>
    </main>
  )
}

export default MenuPrincipal
