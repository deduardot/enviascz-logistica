import axios from 'axios'

export const TOKEN_STORAGE_KEY = 'enviascz_token'
export const UNAUTHORIZED_EVENT = 'enviascz:unauthorized'
export const MENSAJE_SIN_COMUNICACION =
  'Sin comunicación con el servidor del sistema. Verifique que el servicio esté activo e intente nuevamente.'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000/api',
  timeout: 10000,
  headers: {
    Accept: 'application/json',
    'Content-Type': 'application/json',
  },
})

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_STORAGE_KEY)
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error && (!error.response || error.code === 'ECONNABORTED')) {
      error.message = MENSAJE_SIN_COMUNICACION
      error.esErrorRed = true
      return Promise.reject(error)
    }

    const status = error.response?.status
    const requestUrl = String(error.config?.url || '')
    const esLogin = requestUrl.includes('/auth/login')

    if (status === 401 && !esLogin) {
      localStorage.removeItem(TOKEN_STORAGE_KEY)
      window.dispatchEvent(new Event(UNAUTHORIZED_EVENT))
    }

    return Promise.reject(error)
  },
)

export default api
