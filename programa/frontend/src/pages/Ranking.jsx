import { useEffect, useState } from 'react'
import { Alert, Box, Button, CircularProgress, ToggleButton, ToggleButtonGroup, Typography } from '@mui/material'
import ArrowBackIcon from '@mui/icons-material/ArrowBack'
import EmojiEventsIcon from '@mui/icons-material/EmojiEvents'
import RankingApi from '../api/RankingApi.js'
import './styles/Ranking.css'

/*
 * Entradas: función onVolver para regresar al menú principal.
 * Salidas: selector de temática y tabla con el mejor resultado histórico de cada ganador.
 * Restricciones: el backend debe exponer GET /api/ranking?tematica=.
 * Objetivo: mostrar el ranking histórico separado por temática (RF-22 y RF-32).
 */
function Ranking({ onVolver }) {
  const [tematica, setTematica] = useState(null)
  const [tematicas, setTematicas] = useState([])
  const [ranking, setRanking] = useState([])
  const [cargando, setCargando] = useState(true)
  const [mensajeError, setMensajeError] = useState('')

  useEffect(() => {
    let componenteActivo = true

    RankingApi.obtenerRanking(tematica).then((respuesta) => {
      if (!componenteActivo) return
      if (respuesta.valido) {
        setTematicas(respuesta.tematicas)
        setRanking(respuesta.ranking)
        if (!tematica) setTematica(respuesta.tematica)
        setMensajeError('')
      } else {
        setMensajeError(respuesta.mensaje)
      }
      setCargando(false)
    })

    return () => {
      componenteActivo = false
    }
  }, [tematica])

  /*
   * Entradas: evento del selector y temática elegida (null si se vuelve a pulsar la activa).
   * Salidas: cambia la temática consultada y muestra el estado de carga.
   * Restricciones: ignora null para que siempre haya una temática seleccionada.
   * Objetivo: que el usuario decida qué ranking ver sin mezclar temáticas.
   */
  function cambiarTematica(_evento, nuevaTematica) {
    if (!nuevaTematica || nuevaTematica === tematica) return
    setCargando(true)
    setTematica(nuevaTematica)
  }

  return (
    <Box className="panel-ranking">
      <Box className="encabezado-ranking">
        <Button className="boton-juego volver-ranking" startIcon={<ArrowBackIcon />} onClick={onVolver}>
          Volver
        </Button>
        <Typography component="h2">
          <EmojiEventsIcon aria-hidden="true" />
          Ranking histórico
        </Typography>
        {tematicas.length > 0 && (
          <ToggleButtonGroup
            className="selector-modo-ranking"
            value={tematica}
            exclusive
            onChange={cambiarTematica}
            aria-label="Temática del ranking"
          >
            {tematicas.map((opcion) => (
              <ToggleButton key={opcion} value={opcion}>{opcion}</ToggleButton>
            ))}
          </ToggleButtonGroup>
        )}
        <Typography component="p">Mejor largo de cada ganador. Si empatan, gana quien lo logró en menos tiempo.</Typography>
      </Box>

      {mensajeError && <Alert severity="error">{mensajeError}</Alert>}

      {cargando ? (
        <Box className="estado-ranking">
          <CircularProgress size={28} />
          <Typography>Cargando...</Typography>
        </Box>
      ) : !mensajeError && ranking.length === 0 ? (
        <Box className="estado-ranking">
          <Typography>Todavía no hay partidas de {tematica} registradas.</Typography>
        </Box>
      ) : !mensajeError && (
        <Box className="contenedor-tabla-ranking">
          <table className="tabla-ranking">
            <thead>
              <tr>
                <th scope="col">#</th>
                <th scope="col">Jugador</th>
                <th scope="col">Largo</th>
                <th scope="col">Victorias</th>
              </tr>
            </thead>
            <tbody>
              {ranking.map((resultado, indice) => (
                <tr key={resultado.nickname} className={indice < 3 ? `puesto-ranking-${indice + 1}` : ''}>
                  <td>{indice + 1}</td>
                  <td className="jugador-ranking">{resultado.nickname}</td>
                  <td>{resultado.largo}</td>
                  <td>{resultado.victorias}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Box>
      )}
    </Box>
  )
}

export default Ranking
