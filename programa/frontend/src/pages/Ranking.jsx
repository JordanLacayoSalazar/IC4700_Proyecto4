import { useEffect, useState } from 'react'
import { Alert, Box, Button, CircularProgress, Typography } from '@mui/material'
import ArrowBackIcon from '@mui/icons-material/ArrowBack'
import EmojiEventsIcon from '@mui/icons-material/EmojiEvents'
import RankingApi from '../api/RankingApi.js'
import './styles/Ranking.css'

/*
 * Entradas: función onVolver para regresar al menú principal.
 * Salidas: tabla con el historial de ganadores, mensaje de carga, de error o de lista vacía.
 * Restricciones: el backend debe exponer GET /api/ranking.
 * Objetivo: mostrar el ranking histórico de partidas (RF-22 y RF-32).
 */
function Ranking({ onVolver }) {
  const [ganadores, setGanadores] = useState([])
  const [cargando, setCargando] = useState(true)
  const [mensajeError, setMensajeError] = useState('')

  useEffect(() => {
    let componenteActivo = true

    RankingApi.obtenerHistorialGanadores().then((respuesta) => {
      if (!componenteActivo) return
      if (respuesta.valido) {
        setGanadores(respuesta.ganadores)
      } else {
        setMensajeError(respuesta.mensaje)
      }
      setCargando(false)
    })

    return () => {
      componenteActivo = false
    }
  }, [])

  return (
    <Box className="panel-ranking">
      <Box className="encabezado-ranking">
        <Button className="boton-juego volver-ranking" startIcon={<ArrowBackIcon />} onClick={onVolver}>
          Volver
        </Button>
        <Typography component="h2">
          <EmojiEventsIcon aria-hidden="true" />
          Ranking de ganadores
        </Typography>
        <Typography component="p">Historial de los ganadores de cada partida, de la más reciente a la más antigua.</Typography>
      </Box>

      {mensajeError && <Alert severity="error">{mensajeError}</Alert>}

      {cargando ? (
        <Box className="estado-ranking">
          <CircularProgress size={28} />
          <Typography>Cargando...</Typography>
        </Box>
      ) : !mensajeError && ganadores.length === 0 ? (
        <Box className="estado-ranking">
          <Typography>Todavía no hay partidas registradas.</Typography>
        </Box>
      ) : !mensajeError && (
        <Box className="contenedor-tabla-ranking">
          <table className="tabla-ranking">
            <thead>
              <tr>
                <th scope="col">#</th>
                <th scope="col">Ganador</th>
                <th scope="col">Largo</th>
                <th scope="col">Temática</th>
                <th scope="col">Tipo</th>
                <th scope="col">Código</th>
              </tr>
            </thead>
            <tbody>
              {ganadores.map((ganador, indice) => (
                <tr key={`${ganador.codigo}-${ganador.nickname}`}>
                  <td>{indice + 1}</td>
                  <td>{ganador.nickname}</td>
                  <td>{ganador.largo}</td>
                  <td>{ganador.tematica}</td>
                  <td>{ganador.tipoJuego === 'tiempo' ? 'Tiempo' : 'Largo'}</td>
                  <td className="codigo-ranking">{ganador.codigo}</td>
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
