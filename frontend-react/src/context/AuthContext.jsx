import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import api, { TOKEN_STORAGE_KEY, UNAUTHORIZED_EVENT } from '../api/axios'

const AuthContext = createContext(null)

function leerTokenAlmacenado() {
  try {
    return localStorage.getItem(TOKEN_STORAGE_KEY)
  } catch {
    return null
  }
}

export function AuthProvider({ children }) {
  const [token, setToken] = useState(leerTokenAlmacenado)
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(() => Boolean(leerTokenAlmacenado()))

  useEffect(() => {
    const manejarNoAutorizado = () => {
      setToken(null)
      setUser(null)
      setLoading(false)
    }

    window.addEventListener(UNAUTHORIZED_EVENT, manejarNoAutorizado)
    return () => window.removeEventListener(UNAUTHORIZED_EVENT, manejarNoAutorizado)
  }, [])

  useEffect(() => {
    if (!token) {
      return undefined
    }

    let activo = true

    api
      .get('/auth/me')
      .then((response) => {
        if (activo) {
          setUser(response.data?.user ?? null)
        }
      })
      .catch(() => {
        if (activo) {
          try {
            localStorage.removeItem(TOKEN_STORAGE_KEY)
          } catch {
            // Ignorar error de almacenamiento
          }
          setToken(null)
          setUser(null)
        }
      })
      .finally(() => {
        if (activo) {
          setLoading(false)
        }
      })

    return () => {
      activo = false
    }
  }, [token])

  const login = useCallback(async (email, password) => {
    const response = await api.post('/auth/login', { email, password })
    const nuevoToken = response.data?.token
    const usuario = response.data?.user

    if (nuevoToken) {
      localStorage.setItem(TOKEN_STORAGE_KEY, nuevoToken)
      setToken(nuevoToken)
    }

    setUser(usuario ?? null)
    setLoading(false)

    return usuario
  }, [])

  const logout = useCallback(async () => {
    try {
      await api.post('/auth/logout')
    } catch {
      // Cerrar sesión localmente incluso si el token ya expiró
    } finally {
      try {
        localStorage.removeItem(TOKEN_STORAGE_KEY)
      } catch {
        // Ignorar error de almacenamiento
      }
      setToken(null)
      setUser(null)
      setLoading(false)
    }
  }, [])

  const value = useMemo(
    () => ({
      user,
      token,
      loading,
      isAuthenticated: Boolean(user && token),
      isAdmin: user?.role === 'admin',
      isOperador: user?.role === 'operador',
      login,
      logout,
    }),
    [user, token, loading, login, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth debe utilizarse dentro de un AuthProvider.')
  }
  return context
}
