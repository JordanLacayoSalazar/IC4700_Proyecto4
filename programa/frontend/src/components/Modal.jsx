import { useId } from 'react'
import {
  Box,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
} from '@mui/material'
import WarningAmberIcon from '@mui/icons-material/WarningAmber'

/*
 * Entradas: abierto (true o false), título, mensaje, función de cierre y botones o contenido adicional.
 * Salidas: diálogo modal con título, mensaje y acciones recibidas como children.
 * Restricciones: abierto debe ser booleano; onCerrar debe cerrar el diálogo; children puede contener acciones.
 * Objetivo: reutilizar una confirmación visual en las distintas pantallas de la aplicación.
 */
function Modal({ abierto, titulo, mensaje, onCerrar, children }) {
  const identificador = useId()

  return (
    <Dialog
      open={abierto}
      onClose={onCerrar}
      aria-labelledby={`${identificador}-titulo`}
      aria-describedby={`${identificador}-mensaje`}
      slotProps={{
        paper: {
          sx: {
            border: '1px solid #4bfa835c',
            borderRadius: 3,
            backgroundColor: '#0e110f',
            color: '#e9eee9',
          },
        },
      }}
    >
      <DialogTitle
        id={`${identificador}-titulo`}
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 1.5,
          color: '#e9eee9',
          fontFamily: 'Pixel Emulator, sans-serif',
          textAlign: 'center',
        }}
      >
        <WarningAmberIcon sx={{ color: '#0ed145' }} />
        {titulo}
      </DialogTitle>

      <DialogContent dividers>
        <Box
          id={`${identificador}-mensaje`}
          sx={{
            color: '#929b94',
            fontFamily: 'Pixel Emulator, sans-serif',
            fontSize: '0.8rem',
            lineHeight: 1.6,
            textAlign: 'center',
          }}
        >
          {mensaje}
        </Box>
      </DialogContent>

      <DialogActions
        sx={{
          px: 3,
          pb: 2,
          '& .MuiButton-root': {
            borderColor: '#4bfa839e',
            color: '#e9eee9',
            fontFamily: 'Pixel Emulator, sans-serif',
            textTransform: 'none',
          },
          '& .MuiButton-contained': {
            backgroundColor: '#4bfa8314',
          },
          '& .MuiButton-contained:hover': {
            backgroundColor: '#0ed145',
            color: '#061009',
          },
          '& .MuiButton-text:hover': {
            backgroundColor: '#4bfa8314',
          },
        }}
      >
        {children}
      </DialogActions>
    </Dialog>
  )
}

export default Modal
