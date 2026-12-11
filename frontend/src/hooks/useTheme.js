import { useEffect, useState } from 'react'

const THEME_KEY = 'chat-prueba-tema'

function cargarTema() {
  return localStorage.getItem(THEME_KEY) === 'dark' ? 'dark' : 'light'
}

export function useTheme() {
  const [tema, setTema] = useState(cargarTema)

  useEffect(() => {
    localStorage.setItem(THEME_KEY, tema)
  }, [tema])

  function alternarTema() {
    setTema((actual) => (actual === 'dark' ? 'light' : 'dark'))
  }

  return { tema, alternarTema }
}
