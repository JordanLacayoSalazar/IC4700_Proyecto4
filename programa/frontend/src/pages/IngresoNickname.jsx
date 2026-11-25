import { useEffect, useState } from 'react'
import DoubleArrowIcon from '@mui/icons-material/DoubleArrow';
import CheckIcon from '@mui/icons-material/Check'
import CloseIcon from '@mui/icons-material/Close'
import { Box, Button, InputAdornment, TextField, Typography } from '@mui/material'
import { motion } from 'motion/react'
import NicknameApi from '../api/NicknameApi.js'
import './styles/IngresoNickname.css'

const CajaAnimada = motion.create(Box)
const BotonAnimado = motion.create(Button)
const PantallaAnimada = motion.create(Box)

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
  const [nicknameVerificado, setNicknameVerificado] = useState('')

  useEffect(() => {
    function onConectar() {
      setConectado(true)
    }

    function onDesconectar() {
      setConectado(false)
      setReservando(false)
      setEstado('sin-conexion')
      setMensaje('Se perdió la conexión con el servidor. Reconectando…')
      setNicknameVerificado('')
    }

    function onErrorDeConexion() {
      setConectado(false)
      setEstado('sin-conexion')
      setMensaje('No se pudo conectar con el servidor.')
      setNicknameVerificado('')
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
    if (!nicknameEscrito || !conectado) return undefined

    let solicitudActiva = true

    const temporizador = window.setTimeout(() => {
      NicknameApi.verificarDisponibilidad(nicknameEscrito).then((respuesta) => {
        if (!solicitudActiva) return
        setNicknameVerificado(nicknameEscrito)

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

  const nicknameEscrito = nickname.trim()

  let estadoVisible
  let mensajeVisible
  if (!nicknameEscrito) {
    estadoVisible = 'vacio'
    mensajeVisible = conectado
      ? 'Escribe un nickname para comprobar si está disponible.'
      : 'Conectando con el servidor…'
  } else if (!conectado) {
    estadoVisible = 'sin-conexion'
    mensajeVisible = 'Espera a que se conecte el servidor para verificar el nickname.'
  } else if (nicknameVerificado !== nicknameEscrito) {
    estadoVisible = 'verificando'
    mensajeVisible = 'Verificando disponibilidad…'
  } else {
    estadoVisible = estado
    mensajeVisible = mensaje
  }

  const puedeIngresar = estadoVisible === 'disponible' && conectado && !reservando


  return (
    <PantallaAnimada
      component="main"
      className="pagina-nickname"
      initial={{ opacity: 1, scale: 1 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.82 }}
      transition={{ duration: 0.4, ease: [0.4, 0, 0.2, 1] }}
    >
      <CajaAnimada
        className="contenido-pagina-nickname"
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
      >
        <Box className="etiqueta-proyecto">Proyecto 4</Box>
        <Box className={`estado-servidor ${conectado ? 'conectado' : 'desconectado'}`}>
          <Box component="span" className="punto-estado" />
          {conectado ? 'Servidor conectado' : 'El servidor está apagado.'}
        </Box>

        <Box component="section" className="contenido-nickname">
          <Box className="titulo-institucion">INSTITUTO TECNOLÓGICO DE COSTA RICA</Box>
          <Box className="titulo-curso">IC4700 - LENGUAJES DE PROGRAMACIÓN</Box>
          <Typography component="h1" className="titulo-juego">
            Multijugador
            <Box component="span" className="titulo-juego-linea">Snake</Box>
          </Typography>
          <Box className="nombres-estudiantes">
            <Box component="span">Jordan Javier Lacayo Salazar</Box>
            <Box component="span">Jeremy Alexander Montero Abarca</Box>
            <Box component="span">David Fernández Torres</Box>
          </Box>

          <Box component="form" className="formulario-nickname" onSubmit={ingresarAlMenu}>
            <TextField
              className={`campo-nickname ${estadoVisible === 'disponible' ? 'campo-disponible' : ''} ${estadoVisible === 'ocupado' ? 'campo-ocupado' : ''}`}
              label="NICKNAME"
              variant="outlined"
              name="nickname"
              type="text"
              autoComplete="nickname"
              placeholder="Escribe tu nickname único"
              value={nickname}
              onChange={(evento) => setNickname(evento.target.value)}
              slotProps={{
                htmlInput: { maxLength: 32, 'aria-describedby': 'mensaje-nickname' },
                input: {
                  endAdornment: (
                    <InputAdornment position="end">
                      {estadoVisible === 'disponible' && <CheckIcon className="icono-disponible" aria-label="Disponible" />}
                      {estadoVisible === 'ocupado' && <CloseIcon className="icono-ocupado" aria-label="No disponible" />}
                      {estadoVisible === 'verificando' && (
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
              className={`mensaje-nickname estado-${estadoVisible}`}
              role="status"
              aria-live="polite"
            >
              <Box component="span" className="punto-mensaje" />
              {mensajeVisible}
            </Box>

            <BotonAnimado
              className={`boton-ingresar ${puedeIngresar ? 'boton-activo' : ''}`}
              variant="contained"
              type="submit" disabled={!puedeIngresar}
              whileHover={puedeIngresar
                ? {
                  y: -3,
                  backgroundColor: '#0ed145',
                  borderColor: '#4bfa839e',
                  color: '#061009',
                  boxShadow: '0 10px 18px -8px #0ed145cc',
                }
                : undefined}
              transition={{
                y: { type: 'spring', stiffness: 420, damping: 22 },
                backgroundColor: { duration: 0.1 },
                borderColor: { duration: 0.1 },
                color: { duration: 0.1 },
                boxShadow: { duration: 0.25 },
              }}
              endIcon={!reservando && <DoubleArrowIcon aria-hidden="true" />}
            >
              {reservando ? 'Ingresando…' : 'Ingresar al menú'}
            </BotonAnimado>
          </Box>
        </Box>
      </CajaAnimada>
    </PantallaAnimada>
  )
}

export default IngresoNickname
