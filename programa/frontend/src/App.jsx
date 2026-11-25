import { useState } from 'react'
import IngresoNickname from './pages/IngresoNickname.jsx'
import MenuPrincipal from './pages/MenuPrincipal.jsx'

function App() {
  const [nicknameActivo, setNicknameActivo] = useState('')

  if (nicknameActivo) {
    return <MenuPrincipal nickname={nicknameActivo} />
  }

  return <IngresoNickname onIngresar={setNicknameActivo} />
}

export default App
