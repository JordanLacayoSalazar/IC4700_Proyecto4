import { useEffect, useState } from 'react'
import ArrowForwardIcon from '@mui/icons-material/ArrowForward'
import CheckIcon from '@mui/icons-material/Check'
import CloseIcon from '@mui/icons-material/Close'
import { Box, Button, InputAdornment, TextField, Typography } from '@mui/material'
import { motion } from 'motion/react'
import NicknameApi from '../api/NicknameApi.js'
import './styles/IngresoNickname.css'

const CajaAnimada = motion(Box)

/*
 * Entradas: propiedad onIngresar, función que recibe el nickname reservado.
 * Salidas: componente de interfaz para escribir y verificar un nickname.
 * Restricciones: onIngresar debe ser una función; NicknameApi debe poder comunicarse con el servidor.
 * Objetivo: permitir que la persona compruebe la disponibilidad de un nickname y lo reserve para entrar al menú.
 */
function IngresoNickname({ onIngresar }) {
  const [nickname, setNickname] = useState('')
  const [conectado, setConectado] = useState(NicknameApi.estaConectado())
  const [estado, setEstado] = useState('vacio')
  const [mensaje, setMensaje] = useState('Escribe un nickname para comprobar si está disponible.')
  const [reservando, setReservando] = useState(false)

  useEffect(() => {
    function onConectar() {
      setConectado(true)
    }

    function onDesconectar() {
      setConectado(false)
      setReservando(false)
      setEstado('sin-conexion')
      setMensaje('Se perdió la conexión con el servidor. Reconectando…')
    }

    function onErrorDeConexion() {
      setConectado(false)
      setEstado('sin-conexion')
      setMensaje('No se pudo conectar con el servidor.')
    }

    NicknameApi.encenderListeners({
      onConectar,
      onDesconectar,
      onError: onErrorDeConexion,
    })

    // El socket pudo conectarse antes de registrar estos escuchadores.
    if (NicknameApi.estaConectado()) {
      onConectar()
    }

    // React ejecuta esta limpieza al salir y el API retira los eventos del socket.
    return () => NicknameApi.apagarListeners()
  }, [])


  useEffect(() => {
    const nicknameEscrito = nickname.trim()
    if (!nicknameEscrito) {
      setEstado('vacio')
      setMensaje(conectado
        ? 'Escribe un nickname para comprobar si está disponible.'
        : 'Conectando con el servidor…')
      return undefined
    }

    if (!conectado) {
      setEstado('sin-conexion')
      setMensaje('Espera a que se conecte el servidor para verificar el nickname.')
      return undefined
    }

    setEstado('verificando')
    setMensaje('Verificando disponibilidad…')
    let solicitudActiva = true

    const temporizador = window.setTimeout(() => {
      NicknameApi.verificarDisponibilidad(nicknameEscrito).then((respuesta) => {
        if (!solicitudActiva) return

        if (respuesta && respuesta.valido && respuesta.disponible) {
          setEstado('disponible')
          setMensaje('¡Nickname disponible!')
        } else {
          setEstado('ocupado')
          setMensaje(respuesta && respuesta.mensaje
            ? respuesta.mensaje
            : 'No se pudo verificar el nickname.')
        }
      })
    }, 300)

    return () => {
      solicitudActiva = false
      window.clearTimeout(temporizador)
    }
  }, [nickname, conectado])

  /*
   * Entradas: evento de envío del formulario.
   * Salidas: reserva el nickname y llama onIngresar si la reserva tiene éxito. Si falla, actualiza el mensaje de estado.
   * Restricciones: requiere un nickname disponible, una conexión activa y que no haya otra reserva en curso.
   * Objetivo: validar y reservar el nickname antes de permitir el ingreso al menú.
   */
  function ingresarAlMenu(evento) {
    evento.preventDefault()
    if (estado !== 'disponible' || !conectado || reservando) return

    setReservando(true)
    NicknameApi.reservarNickname(nickname.trim()).then((respuesta) => {
      setReservando(false)

      if (respuesta && respuesta.reservado && respuesta.valido) {
        onIngresar(respuesta.nickname)
        return
      }

      setEstado('ocupado')
      setMensaje(respuesta && respuesta.mensaje
        ? respuesta.mensaje
        : 'No se pudo reservar el nickname. Inténtalo de nuevo.')
    })
  }

  const puedeIngresar = estado === 'disponible' && conectado && !reservando

  return (
    <Box component="main" className="pagina-nickname fondo-cuadriculado">
      <CajaAnimada
        className="contenido-pagina-nickname"
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
      >
        <Box component="header" className="barra-nickname">
          <Box className={`estado-servidor ${conectado ? 'conectado' : 'desconectado'}`}>
            <Box component="span" className="punto-estado" />
            {conectado ? 'Servidor conectado' : 'Conectando'}
          </Box>
        </Box>

        <Box component="section" className="contenido-nickname" aria-labelledby="titulo-nickname">
          <Box className="etiqueta-seccion"><Box component="span" /> ACCESO DE JUGADOR</Box>
          <Typography component="h1" id="titulo-nickname" className="titulo-nickname">Multijugador Snake</Typography>
          <Typography component="p" className="descripcion-nickname">
            Elige un nickname único para entrar a la arena.
          </Typography>

          <Box component="form" className="formulario-nickname" onSubmit={ingresarAlMenu}>
            <TextField
              className={`campo-nickname ${estado === 'disponible' ? 'campo-disponible' : ''} ${estado === 'ocupado' ? 'campo-ocupado' : ''}`}
              label="NICKNAME"
              variant="outlined"
              name="nickname"
              type="text"
              autoComplete="nickname"
              placeholder="Escribe tu nickname"
              value={nickname}
              onChange={(evento) => setNickname(evento.target.value)}
              slotProps={{
                htmlInput: { maxLength: 32, 'aria-describedby': 'mensaje-nickname' },
                input: {
                  endAdornment: (
                    <InputAdornment position="end">
                      {estado === 'disponible' && <CheckIcon className="icono-disponible" aria-label="Disponible" />}
                      {estado === 'ocupado' && <CloseIcon className="icono-ocupado" aria-label="No disponible" />}
                      {estado === 'verificando' && (
                        <CajaAnimada
                          className="indicador-carga"
                          aria-label="Verificando"
                          animate={{ rotate: 360 }}
                          transition={{ duration: 0.8, ease: 'linear', repeat: Infinity }}
                        />
                      )}
                    </InputAdornment>
                  ),
                },
              }}
              error={estado === 'ocupado'}
              autoFocus
              fullWidth
            />

            <Box
              id="mensaje-nickname"
              className={`mensaje-nickname estado-${estado}`}
              role="status"
              aria-live="polite"
            >
              <Box component="span" className="punto-mensaje" />
              {mensaje}
            </Box>

            <Button className="boton-ingresar" type="submit" disabled={!puedeIngresar} endIcon={!reservando && <ArrowForwardIcon aria-hidden="true" />}>
              {reservando ? 'Ingresando…' : 'Ingresar al menú'}
            </Button>
          </Box>

          <Typography component="p" className="nota-nickname">Tu nickname debe estar disponible para continuar.</Typography>
        </Box>

        <Box component="footer" className="pie-nickname">
          <Typography component="p" className="equipo-etiqueta">Integrantes:</Typography>
          <Box className="nombres-estudiantes">
            <Box component="span">Jordan Javier Lacayo Salazar</Box>
            <Box component="span">Jeremy Alexander Montero Abarca</Box>
            <Box component="span">David Fernández Torres</Box>
          </Box>
        </Box>
      </CajaAnimada>
    </Box>
  )
}

export default IngresoNickname
