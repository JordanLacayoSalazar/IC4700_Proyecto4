import { useState } from 'react'
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  FormControl,
  FormControlLabel,
  FormHelperText,
  IconButton,
  InputAdornment,
  InputLabel,
  MenuItem,
  Radio,
  RadioGroup,
  Select,
  TextField,
  Typography,
} from '@mui/material'
import ArrowLeftIcon from '@mui/icons-material/ArrowLeft'
import ArrowRightIcon from '@mui/icons-material/ArrowRight'
import '../pages/styles/CrearPartida.css'

const estiloMenuTematica = {
  slotProps: {
    paper: {
      sx: {
        backgroundColor: '#0e110f',
        color: '#e9eee9',
        border: '1px solid #4bfa835c',
        '& .MuiMenuItem-root': { fontFamily: "'Pixel Emulator', sans-serif" },
        '& .MuiMenuItem-root:hover': { backgroundColor: '#18211a' },
        '& .MuiMenuItem-root.Mui-selected': { backgroundColor: '#0ed14533' },
        '& .MuiMenuItem-root.Mui-selected:hover': { backgroundColor: '#0ed14552' },
      },
    },
  },
}

/*
 * Entradas: opciones del servidor, valores iniciales, texto del botón, función onEnviar(datos) que devuelve la respuesta
 *           del servidor y encabezado como children.
 * Salidas: formulario con tipo de juego, objetivo, temática y cantidad de jugadores, con errores por campo.
 * Restricciones: onEnviar debe devolver { valido, campo?, mensaje? }; la validación definitiva la hace el servidor.
 * Objetivo: compartir el mismo formulario al crear y al editar una partida.
 */
function FormularioPartida({ opciones, valoresIniciales, textoEnviar, onEnviar, children }) {
  const [tipoJuego, setTipoJuego] = useState(valoresIniciales.tipoJuego)
  const [valorObjetivo, setValorObjetivo] = useState(String(valoresIniciales.valorObjetivo))
  const [tematica, setTematica] = useState(valoresIniciales.tematica)
  const [cantidadJugadores, setCantidadJugadores] = useState(String(valoresIniciales.cantidadJugadores))
  const [mensajeError, setMensajeError] = useState('')
  const [erroresCampos, setErroresCampos] = useState({})
  const [enviando, setEnviando] = useState(false)

  /*
   * Entradas: evento de envío del formulario.
   * Salidas: entrega los datos a onEnviar y muestra los errores que devuelva el servidor.
   * Restricciones: evita el envío HTML normal.
   * Objetivo: enviar la configuración seleccionada.
   */
  async function enviarFormulario(evento) {
    evento.preventDefault()
    setMensajeError('')
    setErroresCampos({})
    setEnviando(true)
    try {
      const respuesta = await onEnviar({
        tipoJuego,
        valorObjetivo: Number(valorObjetivo),
        tematica,
        cantidadJugadores: Number(cantidadJugadores),
      })

      if (respuesta.valido) return
      if (respuesta.campo) {
        setErroresCampos({ [respuesta.campo]: respuesta.mensaje })
      } else {
        setMensajeError(respuesta.mensaje)
      }
    } catch {
      setMensajeError('No se pudo enviar la partida. Revisa la conexión e inténtalo de nuevo.')
    } finally {
      setEnviando(false)
    }
  }

  /*
   * Entradas: cambio numérico, normalmente -1 para disminuir o 1 para aumentar.
   * Salidas: actualiza el valor objetivo según el tipo de juego y limpia su error de campo.
   * Restricciones: Tiempo cambia en pasos de 0.1 y permite mínimo 0; Largo cambia en enteros y permite mínimo 2.
   * Objetivo: controlar el tiempo límite o el largo meta mediante las flechas del formulario.
   */
  function cambiarValorObjetivo(cambio) {
    const paso = tipoJuego === 'tiempo' ? 0.1 : 1
    const valorMinimo = tipoJuego === 'tiempo' ? 0 : 2
    const valorActual = Number(valorObjetivo)
    const valorBase = Number.isFinite(valorActual) ? valorActual : valorMinimo
    const siguienteValor = Math.max(valorMinimo, valorBase + cambio * paso)
    setValorObjetivo(tipoJuego === 'tiempo' ? siguienteValor.toFixed(1) : String(Math.round(siguienteValor)))
    setErroresCampos((errores) => ({ ...errores, valorObjetivo: '' }))
  }

  /*
   * Entradas: cambio entero, normalmente -1 para disminuir o 1 para aumentar.
   * Salidas: actualiza la cantidad de jugadores y limpia su error de campo.
   * Restricciones: el valor no puede bajar de 2; el máximo se valida en el backend.
   * Objetivo: permitir ajustar la cantidad de participantes con las flechas del formulario.
   */
  function cambiarCantidadJugadores(cambio) {
    const valorActual = Number(cantidadJugadores)
    const valorBase = Number.isFinite(valorActual) ? valorActual : 2
    setCantidadJugadores(String(Math.max(2, valorBase + cambio)))
    setErroresCampos((errores) => ({ ...errores, cantidadJugadores: '' }))
  }

  return (
    <Box component="form" className="crear-partida" onSubmit={enviarFormulario} noValidate>
      {children}

      {mensajeError && <Alert severity="error" className="alerta-creacion">{mensajeError}</Alert>}

      <FormControl className="campo-creacion tipo-juego-creacion">
        <Typography component="span" className="etiqueta-campo">Tipo de juego</Typography>
        <RadioGroup row value={tipoJuego} onChange={(evento) => {
          const nuevoTipoJuego = evento.target.value
          if (nuevoTipoJuego === 'largo' && valorObjetivo !== '') {
            const valorNumerico = Number(valorObjetivo)
            if (Number.isFinite(valorNumerico)) {
              setValorObjetivo(String(Math.max(2, Math.round(valorNumerico))))
            }
          }
          setTipoJuego(nuevoTipoJuego)
          setErroresCampos((errores) => ({ ...errores, tipoJuego: '' }))
        }}>
          <FormControlLabel value="tiempo" control={<Radio />} label="Tiempo" />
          <FormControlLabel value="largo" control={<Radio />} label="Largo" />
        </RadioGroup>
        {erroresCampos.tipoJuego && <FormHelperText>{erroresCampos.tipoJuego}</FormHelperText>}
      </FormControl>

      <TextField
        className="campo-creacion"
        label={tipoJuego === 'tiempo' ? 'Duración de la partida en minutos' : 'Longitud de serpiente a alcanzar'}
        type="number"
        value={valorObjetivo}
        onChange={(evento) => {
          setValorObjetivo(evento.target.value)
          setErroresCampos((errores) => ({ ...errores, valorObjetivo: '' }))
        }}
        error={Boolean(erroresCampos.valorObjetivo)}
        helperText={erroresCampos.valorObjetivo}
        slotProps={{
          htmlInput: {
            min: tipoJuego === 'tiempo' ? 0 : 2,
            step: tipoJuego === 'tiempo' ? 0.1 : 1,
          },
          input: {
            endAdornment: (
              <InputAdornment position="end" className="flechas-input">
                <IconButton aria-label="Disminuir valor objetivo" onClick={() => cambiarValorObjetivo(-1)} size="small">
                  <ArrowLeftIcon />
                </IconButton>
                <IconButton aria-label="Aumentar valor objetivo" onClick={() => cambiarValorObjetivo(1)} size="small">
                  <ArrowRightIcon />
                </IconButton>
              </InputAdornment>
            ),
          },
        }}
      />

      <FormControl className="campo-creacion" error={Boolean(erroresCampos.tematica)}>
        <InputLabel id="tematica-partida-label">Temática</InputLabel>
        <Select
          labelId="tematica-partida-label"
          value={tematica}
          label="Temática"
          onChange={(evento) => {
            setTematica(evento.target.value)
            setErroresCampos((errores) => ({ ...errores, tematica: '' }))
          }}
          MenuProps={estiloMenuTematica}
        >
          {opciones.tematicas.map((valor) => (
            <MenuItem key={valor} value={valor}>{valor}</MenuItem>
          ))}
        </Select>
        {erroresCampos.tematica && <FormHelperText>{erroresCampos.tematica}</FormHelperText>}
      </FormControl>

      <TextField
        className="campo-creacion"
        label="Cantidad de jugadores"
        type="number"
        value={cantidadJugadores}
        onChange={(evento) => {
          setCantidadJugadores(evento.target.value)
          setErroresCampos((errores) => ({ ...errores, cantidadJugadores: '' }))
        }}
        error={Boolean(erroresCampos.cantidadJugadores)}
        helperText={erroresCampos.cantidadJugadores || `Mínimo ${opciones.cantidadMinimaJugadores} jugadores y máximo ${opciones.cantidadMaximaJugadores} jugadores.`}
        slotProps={{
          htmlInput: { min: 2, step: 1 },
          input: {
            endAdornment: (
              <InputAdornment position="end" className="flechas-input">
                <IconButton aria-label="Disminuir cantidad de jugadores" onClick={() => cambiarCantidadJugadores(-1)} size="small">
                  <ArrowLeftIcon />
                </IconButton>
                <IconButton aria-label="Aumentar cantidad de jugadores" onClick={() => cambiarCantidadJugadores(1)} size="small">
                  <ArrowRightIcon />
                </IconButton>
              </InputAdornment>
            ),
          },
        }}
      />

      <Button className="boton-juego boton-crear-partida" type="submit" variant="contained" disabled={enviando || !tematica}>
        {enviando ? <CircularProgress size={22} /> : textoEnviar}
      </Button>
    </Box>
  )
}

export default FormularioPartida
