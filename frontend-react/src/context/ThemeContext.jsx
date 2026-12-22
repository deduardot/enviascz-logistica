import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'

const THEME_STORAGE_KEY = 'enviascz_theme'

const ThemeContext = createContext(null)

function obtenerTemaInicial() {
  try {
    const guardado = localStorage.getItem(THEME_STORAGE_KEY)
    if (guardado === 'dark' || guardado === 'light') {
      return guardado
    }
  } catch {
    // Continuar con preferencia del sistema
  }

  if (typeof window !== 'undefined' && window.matchMedia) {
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
  }

  return 'light'
}

export function ThemeProvider({ children }) {
  const [theme, setThemeState] = useState(obtenerTemaInicial)

  useEffect(() => {
    const root = document.documentElement
    root.classList.toggle('dark', theme === 'dark')
    root.style.colorScheme = theme
  }, [theme])

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) {
      return undefined
    }

    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)')

    const manejarCambioSistema = (evento) => {
      try {
        const preferenciaGuardada = localStorage.getItem(THEME_STORAGE_KEY)
        if (!preferenciaGuardada) {
          setThemeState(evento.matches ? 'dark' : 'light')
        }
      } catch {
        setThemeState(evento.matches ? 'dark' : 'light')
      }
    }

    mediaQuery.addEventListener('change', manejarCambioSistema)
    return () => mediaQuery.removeEventListener('change', manejarCambioSistema)
  }, [])

  const setTheme = useCallback((nuevoTema) => {
    if (nuevoTema !== 'light' && nuevoTema !== 'dark') {
      return
    }
    try {
      localStorage.setItem(THEME_STORAGE_KEY, nuevoTema)
    } catch {
      // Ignorar si localStorage no está disponible
    }
    setThemeState(nuevoTema)
  }, [])

  const toggleTheme = useCallback(() => {
    setThemeState((anterior) => {
      const siguiente = anterior === 'dark' ? 'light' : 'dark'
      try {
        localStorage.setItem(THEME_STORAGE_KEY, siguiente)
      } catch {
        // Ignorar si localStorage no está disponible
      }
      return siguiente
    })
  }, [])

  const value = useMemo(
    () => ({
      theme,
      isDark: theme === 'dark',
      setTheme,
      toggleTheme,
    }),
    [theme, setTheme, toggleTheme],
  )

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useTheme() {
  const context = useContext(ThemeContext)
  if (!context) {
    throw new Error('useTheme debe utilizarse dentro de un ThemeProvider.')
  }
  return context
}
