import { useEffect, useRef } from 'react'
import { Box, Typography } from '@mui/material'
import './styles/TableroJuego.css'

/*
 * Entradas: tablero serializado por el servidor y código de partida.
 * Salidas: canvas cuadrado con la matriz, su cuadrícula y las serpientes iniciales.
 * Restricciones: el tablero debe incluir un tamaño positivo y posiciones válidas.
 * Objetivo: dibujar el tablero 11n x 11n en el cliente de acuerdo con RF-10.
 */
function TableroJuego({ tablero, codigoPartida }) {
  const contenedorRef = useRef(null)
  const canvasRef = useRef(null)

  useEffect(() => {
    const contenedor = contenedorRef.current
    const canvas = canvasRef.current
    if (!contenedor || !canvas || !tablero) return undefined

    function dibujar() {
      const lado = Math.floor(contenedor.getBoundingClientRect().width)
      if (lado <= 0) return

      const escala = window.devicePixelRatio || 1
      canvas.width = lado * escala
      canvas.height = lado * escala
      canvas.style.width = `${lado}px`
      canvas.style.height = `${lado}px`

      const contexto = canvas.getContext('2d')
      contexto.setTransform(escala, 0, 0, escala, 0, 0)
      contexto.clearRect(0, 0, lado, lado)

      const tamanoCelda = lado / tablero.tamano
      contexto.fillStyle = '#101510'
      contexto.fillRect(0, 0, lado, lado)

      contexto.strokeStyle = '#2e3a32'
      contexto.lineWidth = 1
      for (let indice = 0; indice <= tablero.tamano; indice += 1) {
        const posicion = indice * tamanoCelda
        contexto.beginPath()
        contexto.moveTo(posicion, 0)
        contexto.lineTo(posicion, lado)
        contexto.stroke()
        contexto.beginPath()
        contexto.moveTo(0, posicion)
        contexto.lineTo(lado, posicion)
        contexto.stroke()
      }

      for (const serpiente of Object.values(tablero.serpientes)) {
        contexto.fillStyle = serpiente.color || '#ffffff'
        contexto.strokeStyle = '#061009'
        contexto.lineWidth = Math.max(1, tamanoCelda * 0.08)

        for (const celda of serpiente.cuerpo) {
          contexto.fillRect(
            celda.columna * tamanoCelda,
            celda.fila * tamanoCelda,
            tamanoCelda,
            tamanoCelda,
          )
          contexto.strokeRect(
            celda.columna * tamanoCelda,
            celda.fila * tamanoCelda,
            tamanoCelda,
            tamanoCelda,
          )
        }
      }
    }

    dibujar()
    const observador = new ResizeObserver(dibujar)
    observador.observe(contenedor)
    return () => observador.disconnect()
  }, [tablero])

  return (
    <Box className="vista-tablero-juego">
      <Typography component="h2">Partida {codigoPartida}</Typography>
      <Typography component="p">
        Tablero: {tablero.tamano} x {tablero.tamano} celdas
      </Typography>
      <Box ref={contenedorRef} className="contenedor-tablero-juego">
        <canvas ref={canvasRef} aria-label={`Tablero cuadrado de ${tablero.tamano} por ${tablero.tamano} celdas`} />
      </Box>
    </Box>
  )
}

export default TableroJuego
