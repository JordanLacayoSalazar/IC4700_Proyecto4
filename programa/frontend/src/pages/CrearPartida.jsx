import { useEffect, useState } from 'react'
import { Alert, Box, Button, CircularProgress, Typography } from '@mui/material'
import ArrowBackIcon from '@mui/icons-material/ArrowBack'
import PartidaApi from '../api/PartidaApi.js'
import FormularioPartida from '../components/FormularioPartida.jsx'
import SalaDeEspera from './SalaDeEspera.jsx'
import './styles/CrearPartida.css'

/*
 * Entradas: nickname reservado y función para volver al menú principal.
 * Salidas: formulario de creación o la sala de espera de la partida creada.
 * Restricciones: necesita conexión con el servidor para cargar opciones y crear partidas.
 * Objetivo: permitir configurar una partida y enviar sus datos al backend para validarlos.
 */
function CrearPartida({ nickname, onVolver }) {
  const [opciones, setOpciones] = useState(null)
  const [partidaCreada, setPartidaCreada] = useState(null)
  const [mensajeError, setMensajeError] = useState('')
  const [cargando, setCargando] = useState(true)

  useEffect(() => {
    let componenteActivo = true

    PartidaApi.obtenerOpcionesCreacion().then((respuesta) => {
      if (!componenteActivo) return
      if (respuesta.valido) {
        setOpciones(respuesta.opciones)
      } else {
        setMensajeError(respuesta.mensaje)
      }
      setCargando(false)
    })

    return () => {
      componenteActivo = false
    }
  }, [])

  /*
   * Entradas: configuración elegida en el formulario.
   * Salidas: respuesta del servidor; si es válida, muestra la sala de espera.
   * Restricciones: requiere conexión con el servidor.
   * Objetivo: solicitar al servidor la creación de la partida.
   */
  async function crearPartida(datosPartida) {
    const respuesta = await PartidaApi.crearPartida(datosPartida)
    if (respuesta.valido) setPartidaCreada(respuesta.partida)
    return respuesta
  }

  if (cargando) {
    return (
      <Box className="crear-partida estado-creacion">
        <CircularProgress sx={{ color: '#0ed145' }} />
        <Typography>Cargando opciones...</Typography>
      </Box>
    )
  }

  if (partidaCreada) {
    return <SalaDeEspera partida={partidaCreada} nickname={nickname} onVolver={onVolver} />
  }

  const encabezado = (
    <Box className="encabezado-creacion">
      <Button className="volver-creacion" startIcon={<ArrowBackIcon />} onClick={onVolver}>Volver</Button>
      <Typography component="h2">Crear partida</Typography>
      <Typography component="p">Configura las reglas de la sala.</Typography>
    </Box>
  )

  if (!opciones) {
    return (
      <Box className="crear-partida">
        {encabezado}
        <Alert severity="error" className="alerta-creacion">{mensajeError}</Alert>
      </Box>
    )
  }

  return (
    <FormularioPartida
      opciones={opciones}
      valoresIniciales={{
        tipoJuego: 'tiempo',
        valorObjetivo: '5',
        tematica: opciones.tematicas[0] || '',
        cantidadJugadores: opciones.cantidadMinimaJugadores,
      }}
      textoEnviar="Crear partida"
      onEnviar={crearPartida}
    >
      {encabezado}
    </FormularioPartida>
  )
}

export default CrearPartida
