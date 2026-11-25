import { useId } from 'react'
import { Dialog, DialogActions, DialogContent, DialogTitle, Typography } from '@mui/material'

/*
 * Entradas: abierto (true o false), título, mensaje, función de cierre y elementos para el área de botones.
 * Salidas: diálogo modal con título, mensaje y acciones definidas por quien lo utiliza.
 * Restricciones: abierto debe ser booleano; título y mensaje deben ser texto; los botones se reciben como children.
 * Objetivo: reutilizar un mismo componente de confirmación y avisos en distintas pantallas.
 */
function Modal({ abierto, titulo, mensaje, onCerrar, children }) {
  const identificador = useId()

  return (
    <Dialog
      open={abierto}
      onClose={onCerrar}
      fullWidth
      maxWidth="xs"
      aria-labelledby={`${identificador}-titulo`}
      aria-describedby={`${identificador}-mensaje`}
      sx={{
        '& .MuiDialog-paper': {
          border: '1px solid #4bfa835c',
          borderRadius: '14px',
          backgroundColor: '#0e110f',
          color: '#e9eee9',
        },
        '& .MuiTypography-root': {
          fontFamily: 'Pixel Emulator, sans-serif',
        },
      }}
    >
      <DialogTitle
        id={`${identificador}-titulo`}
        sx={{
          fontFamily: 'Pixel Emulator, sans-serif',
          textAlign: 'center',
        }}
      >
        {titulo}
      </DialogTitle>
      <DialogContent dividers>
        <Typography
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
        </Typography>
      </DialogContent>
      <DialogActions
        sx={{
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
