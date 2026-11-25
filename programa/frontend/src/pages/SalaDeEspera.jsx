import { useEffect, useState } from 'react'
import { Alert, Box, Button, Typography } from '@mui/material'
import ArrowBackIcon from '@mui/icons-material/ArrowBack'
import ContentCopyIcon from '@mui/icons-material/ContentCopy'
import Modal from '../components/Modal.jsx'
import PartidaApi from '../api/PartidaApi.js'
import './styles/SalaDeEspera.css'

/*
 * Entradas: fecha de expiración enviada por el servidor.
 * Salidas: segundos enteros restantes, con mínimo de cero.
 * Restricciones: la entrada debe ser una fecha que Date pueda interpretar.
 * Objetivo: mostrar el mismo límite de espera que usa el servidor para cancelar la partida.
 */
function calcularSegundosRestantes(fechaExpiracion) {
  const instanteExpiracion = new Date(fechaExpiracion).getTime()
  if (!Number.isFinite(instanteExpiracion)) return 0
  return Math.max(0, Math.ceil((instanteExpiracion - Date.now()) / 1000))
}

/*
 * Entradas: partida creada por el servidor y función para volver al menú.
 * Salidas: código copiable, tiempo restante y confirmación de salida para el último jugador.
 * Restricciones: partida debe incluir código y fechaExpiracion válidos; necesita conexión con el servidor.
 * Objetivo: mantener al jugador en la sala mientras espera y liberar el espacio al retirarse.
 */
function SalaDeEspera({ partida, onVolver }) {
  const [segundosRestantes, setSegundosRestantes] = useState(() => calcularSegundosRestantes(partida.fechaExpiracion))
  const [cantidadJugadores, setCantidadJugadores] = useState(partida.nicknamesUnidos.length)
  const [modalUltimoJugadorAbierto, setModalUltimoJugadorAbierto] = useState(false)
  const [mensaje, setMensaje] = useState('')
  const [mensajeCopia, setMensajeCopia] = useState('')
  const [saliendo, setSaliendo] = useState(false)

  /*
   * Entradas: ninguna.
   * Salidas: copia el código o informa si el navegador no permite copiarlo.
   * Restricciones: requiere API Clipboard disponible en un contexto seguro.
   * Objetivo: facilitar que el creador comparta el código de la sala.
   */
  async function copiarCodigo() {
    try {
      await navigator.clipboard.writeText(partida.codigo)
      setMensajeCopia('Código copiado.')
    } catch {
      setMensajeCopia('No se pudo copiar automáticamente; selecciona el código.')
    }
  }

  /*
   * Entradas: ninguna.
   * Salidas: solicita al servidor retirar al jugador de la sala y vuelve al menú si tuvo éxito.
   * Restricciones: partida debe seguir esperando y el jugador debe pertenecer a ella.
   * Objetivo: liberar su cupo y permitir que el servidor elimine la partida si quedó vacía.
   */
  async function retirarseDeLaSala() {
    setSaliendo(true)
    setMensaje('')

    try {
      const respuesta = await PartidaApi.salirDeSalaEspera(partida.codigo)
      if (!respuesta.valido) {
        setMensaje(respuesta.mensaje || 'No se pudo salir de la sala.')
        return
      }

      onVolver()
    } catch {
      setMensaje('No se pudo conectar con el servidor para salir de la sala.')
    } finally {
      setSaliendo(false)
      setModalUltimoJugadorAbierto(false)
    }
  }

  /*
   * Entradas: ninguna.
   * Salidas: abre la advertencia si el jugador es el último; en otro caso ejecuta la salida.
   * Restricciones: la cantidad de jugadores se mantiene con las actualizaciones de la sala.
   * Objetivo: advertir antes de que la salida del último jugador elimine la partida.
   */
  function solicitarRetiro() {
    if (cantidadJugadores <= 1) {
      setModalUltimoJugadorAbierto(true)
      return
    }

    retirarseDeLaSala()
  }

  useEffect(() => {
    const intervalo = window.setInterval(() => {
      setSegundosRestantes(calcularSegundosRestantes(partida.fechaExpiracion))
    }, 1000)

    return () => window.clearInterval(intervalo)
  }, [partida.fechaExpiracion])

  useEffect(() => {
    let componenteActivo = true

    function actualizarPartidas(partidasActualizadas) {
      if (!componenteActivo) return

      const partidaActualizada = partidasActualizadas.find((elemento) => elemento.codigo === partida.codigo)
      if (partidaActualizada) {
        setCantidadJugadores(partidaActualizada.cantidadJugadoresUnidos)
      }
    }

    PartidaApi.suscribirListaPartidas(actualizarPartidas)

    return () => {
      componenteActivo = false
      PartidaApi.desuscribirListaPartidas(actualizarPartidas)
    }
  }, [partida.codigo])

  const minutos = String(Math.floor(segundosRestantes / 60)).padStart(2, '0')
  const segundos = String(segundosRestantes % 60).padStart(2, '0')

  return (
    <Box className="sala-espera">
      <Typography component="p" className="etiqueta-sala-espera">SALA DE ESPERA</Typography>
      <Typography component="p" className="codigo-sala-espera">{partida.codigo}</Typography>
      <Button
        className="boton-juego boton-copiar-sala"
        variant="outlined"
        startIcon={<ContentCopyIcon />}
        onClick={copiarCodigo}
      >
        Copiar código
      </Button>
      <Typography component="p" className="temporizador-sala-espera">
        Tiempo para iniciar: <span>{minutos}:{segundos}</span>
      </Typography>
      {mensajeCopia && <Typography component="p" className="mensaje-sala-espera">{mensajeCopia}</Typography>}
      {mensaje && <Alert severity="error">{mensaje}</Alert>}
      <Button
        className="boton-juego boton-volver-sala"
        startIcon={<ArrowBackIcon />}
        onClick={solicitarRetiro}
        disabled={saliendo}
      >
        Volver al menú
      </Button>

      <Modal
        abierto={modalUltimoJugadorAbierto}
        titulo="¿Retirarte de la partida?"
        mensaje="Eres el último jugador en la sala. Si te retiras, la partida se eliminará."
        onCerrar={() => setModalUltimoJugadorAbierto(false)}
      >
        <Button className="boton-juego" onClick={() => setModalUltimoJugadorAbierto(false)}>
          Seguir esperando
        </Button>
        <Button className="boton-juego" variant="contained" onClick={retirarseDeLaSala} disabled={saliendo}>
          Retirarme
        </Button>
      </Modal>
    </Box>
  )
}

export default SalaDeEspera
