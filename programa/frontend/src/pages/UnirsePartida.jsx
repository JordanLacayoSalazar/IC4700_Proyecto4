import { useEffect, useState } from 'react'
import { Alert, Box, Button, CircularProgress, Pagination, Typography } from '@mui/material'
import ArrowBackIcon from '@mui/icons-material/ArrowBack'
import PartidaApi from '../api/PartidaApi.js'
import SalaDeEspera from './SalaDeEspera.jsx'
import './styles/UnirsePartida.css'

const PARTIDAS_POR_PAGINA = 5

/*
 * Entradas: nickname y función onVolver para regresar al menú principal.
 * Salidas: pantalla con las partidas que esperan jugadores y sus participantes actuales.
 * Restricciones: el usuario debe tener un nickname reservado y conexión con Socket.IO.
 * Objetivo: mostrar la lista inicial y recibir actualizaciones del servidor sin recargar la página.
 */
function UnirsePartida({ nickname, onVolver }) {
  const [partidaActiva, setPartidaActiva] = useState(null)
  const [partidas, setPartidas] = useState([])
  const [mensajeError, setMensajeError] = useState('')
  const [cargando, setCargando] = useState(true)
  const [paginaActual, setPaginaActual] = useState(1)
  const [codigoEnProceso, setCodigoEnProceso] = useState(null)
  const [codigoConError, setCodigoConError] = useState(null)
  const [mensajeErrorUnirse, setMensajeErrorUnirse] = useState('')

  const cantidadPaginas = Math.max(1, Math.ceil(partidas.length / PARTIDAS_POR_PAGINA))
  const indiceInicial = (paginaActual - 1) * PARTIDAS_POR_PAGINA
  const partidasDeLaPagina = partidas.slice(indiceInicial, indiceInicial + PARTIDAS_POR_PAGINA)

  /*
   * Entradas: resumen de la partida disponible a la que el usuario desea unirse.
   * Salidas: abre la sala de espera si el servidor acepta la unión o muestra el error recibido.
   * Restricciones: la partida debe seguir disponible y tener cupo; el color se elige dentro de la sala.
   * Objetivo: agregar al jugador a la sala sin pedirle el color en esta pantalla.
   */
  async function unirseAPartida(partida) {
    const codigoPartida = partida.codigo
    setCodigoEnProceso(codigoPartida)
    setCodigoConError(null)
    setMensajeErrorUnirse('')

    try {
      const respuesta = await PartidaApi.unirseAPartida(codigoPartida)
      if (!respuesta.valido) {
        setCodigoConError(codigoPartida)
        setMensajeErrorUnirse(respuesta.mensaje)
      } else {
        setPartidaActiva(respuesta.partida)
      }
    } catch {
      setCodigoConError(codigoPartida)
      setMensajeErrorUnirse('No se pudo conectar con el servidor para unirse.')
    } finally {
      setCodigoEnProceso(null)
    }
  }

  useEffect(() => {
    let componenteActivo = true

    /*
     * Entradas: arreglo de resúmenes de partidas enviado por el servidor.
     * Salidas: actualiza la lista y mantiene la página actual dentro de sus límites.
     * Restricciones: no modifica el estado si el componente ya fue desmontado.
     * Objetivo: mostrar en tiempo real las salas disponibles y sus cupos.
     */
    function actualizarPartidas(partidasActualizadas) {
      if (!componenteActivo) return
      setPartidas(partidasActualizadas)
      setPaginaActual((pagina) => Math.min(
        pagina,
        Math.max(1, Math.ceil(partidasActualizadas.length / PARTIDAS_POR_PAGINA)),
      ))
      setMensajeError('')
      setCargando(false)
    }

    PartidaApi.suscribirListaPartidas(actualizarPartidas).then((respuesta) => {
      if (!componenteActivo) return

      if (respuesta.valido) {
        actualizarPartidas(respuesta.partidas)
      } else {
        setMensajeError(respuesta.mensaje)
      }
      setCargando(false)
    })

    return () => {
      componenteActivo = false
      PartidaApi.desuscribirListaPartidas(actualizarPartidas)
      PartidaApi.salirDePartidasEnEspera()
    }
  }, [])

  if (partidaActiva) {
    return <SalaDeEspera partida={partidaActiva} nickname={nickname} onVolver={() => setPartidaActiva(null)} />
  }

  return (
    <Box className="panel-partidas-espera">
      <Box className="encabezado-partidas-espera">
        <Button className="boton-juego volver-partidas-espera" startIcon={<ArrowBackIcon />} onClick={onVolver}>
          Volver
        </Button>
        <Typography component="h2">Partidas por iniciar</Typography>
        <Typography component="p">La lista se actualiza automáticamente.</Typography>
      </Box>

      {mensajeError && <Alert severity="error">{mensajeError}</Alert>}

      {cargando ? (
        <Box className="estado-partidas-espera">
          <CircularProgress size={28} />
          <Typography>Cargando partidas...</Typography>
        </Box>
      ) : !mensajeError && partidas.length === 0 ? (
        <Box className="estado-partidas-espera">
          <Typography>No hay partidas por iniciar en este momento.</Typography>
        </Box>
      ) : (
        <>
          <Box className="lista-partidas-espera">
            {partidasDeLaPagina.map((partida) => {
              const partidaLlena = partida.cantidadJugadoresUnidos >= partida.cantidadJugadores
              const usuarioYaUnido = partida.jugadoresUnidos.includes(nickname)

              let textoBoton
              if (codigoEnProceso === partida.codigo) {
                textoBoton = 'Uniéndose...'
              } else if (usuarioYaUnido) {
                textoBoton = 'Ya unido'
              } else if (partidaLlena) {
                textoBoton = 'Partida llena'
              } else {
                textoBoton = 'Unirse'
              }

              return (
                <Box
                  className={`tarjeta-partida-espera ${partidaLlena ? 'partida-llena' : ''}`}
                  key={partida.codigo}
                >
                  <Box className="encabezado-tarjeta-partida">
                    <Typography component="h3">{partida.codigo}</Typography>
                    <Typography component="span">
                      {partida.cantidadJugadoresUnidos} de {partida.cantidadJugadores} jugadores
                    </Typography>
                  </Box>
                  <Typography component="p"><strong>Temática:</strong> {partida.tematica}</Typography>
                  <Typography component="p">
                    <strong>Tipo:</strong>{' '}
                    {partida.tipoJuego === 'tiempo'
                      ? `Tiempo · ${partida.valorObjetivo} minutos`
                      : `Largo · ${partida.valorObjetivo} celdas`}
                  </Typography>
                  <Box className="jugadores-unidos-partida">
                    <Typography component="span"><strong>Jugadores unidos:</strong></Typography>
                    {partida.jugadoresUnidos.length > 0 ? (
                      <Typography component="span">{partida.jugadoresUnidos.join(', ')}</Typography>
                    ) : (
                      <Typography component="span">Ninguno</Typography>
                    )}
                  </Box>
                  <Button
                    className="boton-juego boton-unirse-partida"
                    variant="outlined"
                    disabled={partidaLlena || usuarioYaUnido || codigoEnProceso !== null}
                    onClick={() => unirseAPartida(partida)}
                  >
                    {textoBoton}
                  </Button>
                  {codigoConError === partida.codigo && mensajeErrorUnirse && (
                    <Alert severity="error" className="error-unirse-partida">{mensajeErrorUnirse}</Alert>
                  )}
                </Box>
              )
            })}
          </Box>
          {cantidadPaginas > 1 && (
            <Pagination
              className="paginacion-partidas-espera"
              count={cantidadPaginas}
              page={paginaActual}
              onChange={(_evento, numeroPagina) => setPaginaActual(numeroPagina)}
              color="primary"
              aria-label="Páginas de partidas disponibles"
            />
          )}
        </>
      )}

    </Box>
  )
}

export default UnirsePartida
