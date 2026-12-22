import { Eye, EyeOff, Loader2, LogIn, Package, Search } from 'lucide-react'
import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import ThemeToggle from '../components/ThemeToggle'
import ToastMessage from '../components/ToastMessage'
import { useAuth } from '../context/AuthContext'
import { extraerErroresApi, validarLogin } from '../utils/validacionesEnvio'

export default function LoginPage() {
  const { isAuthenticated, login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [mostrarPassword, setMostrarPassword] = useState(false)
  const [errores, setErrores] = useState({})
  const [errorGeneral, setErrorGeneral] = useState('')
  const [enviando, setEnviando] = useState(false)

  const destinoPostLogin = location.state?.from?.pathname || '/dashboard'

  if (isAuthenticated) {
    return <Navigate to={destinoPostLogin} replace />
  }

  const manejarEnvio = async (evento) => {
    evento.preventDefault()
    setErrorGeneral('')

    const erroresLocales = validarLogin({ email, password })
    if (Object.keys(erroresLocales).length > 0) {
      setErrores(erroresLocales)
      return
    }

    setErrores({})
    setEnviando(true)

    try {
      await login(email.trim(), password)
      navigate(destinoPostLogin, { replace: true })
    } catch (error) {
      const { errores: erroresServidor, mensajeGeneral } = extraerErroresApi(error)
      setErrores(erroresServidor)
      setErrorGeneral(mensajeGeneral)
    } finally {
      setEnviando(false)
    }
  }

  return (
    <div className="relative flex min-h-screen flex-col justify-center bg-slate-50 px-4 py-10 sm:px-6 dark:bg-slate-950">
      <div className="absolute top-4 right-4">
        <ThemeToggle />
      </div>

      <main className="mx-auto w-full max-w-md">
        <div className="mb-6 flex flex-col items-center text-center">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-sky-600 text-white shadow-md">
            <Package className="h-6 w-6" aria-hidden="true" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            EnviaSCZ
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Sistema de gestión de encomiendas y logística interdepartamental
          </p>
        </div>

        <section
          aria-labelledby="login-heading"
          className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8 dark:border-slate-800 dark:bg-slate-900"
        >
          <h2 id="login-heading" className="text-lg font-semibold text-slate-900 dark:text-white">
            Iniciar sesión
          </h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Ingresa tus credenciales de administrador u operador.
          </p>

          {errorGeneral && (
            <ToastMessage
              tipo="error"
              mensaje={errorGeneral}
              onClose={() => setErrorGeneral('')}
              className="mt-4"
            />
          )}

          <form onSubmit={manejarEnvio} noValidate className="mt-5 space-y-4">
            <div>
              <label
                htmlFor="login-email"
                className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-200"
              >
                Correo electrónico
              </label>
              <input
                id="login-email"
                name="email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value)
                  if (errores.email) {
                    setErrores((prev) => ({ ...prev, email: '' }))
                  }
                }}
                aria-invalid={Boolean(errores.email)}
                aria-describedby={errores.email ? 'login-email-error' : undefined}
                placeholder="operador@enviascz.bo"
                className={`block w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 dark:bg-slate-950 dark:text-white dark:placeholder:text-slate-500 ${
                  errores.email
                    ? 'border-rose-500 dark:border-rose-400'
                    : 'border-slate-300 dark:border-slate-700'
                }`}
              />
              {errores.email && (
                <p
                  id="login-email-error"
                  role="alert"
                  className="mt-1.5 text-xs font-medium text-rose-700 dark:text-rose-400"
                >
                  {errores.email}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="login-password"
                className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-200"
              >
                Contraseña
              </label>
              <div className="relative">
                <input
                  id="login-password"
                  name="password"
                  type={mostrarPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value)
                    if (errores.password) {
                      setErrores((prev) => ({ ...prev, password: '' }))
                    }
                  }}
                  aria-invalid={Boolean(errores.password)}
                  aria-describedby={errores.password ? 'login-password-error' : undefined}
                  placeholder="••••••••"
                  className={`block w-full rounded-xl border bg-white py-2.5 pr-11 pl-3.5 text-sm text-slate-900 placeholder:text-slate-400 dark:bg-slate-950 dark:text-white dark:placeholder:text-slate-500 ${
                    errores.password
                      ? 'border-rose-500 dark:border-rose-400'
                      : 'border-slate-300 dark:border-slate-700'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setMostrarPassword((prev) => !prev)}
                  aria-label={mostrarPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                  className="absolute inset-y-0 right-0 flex items-center px-3 text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200"
                >
                  {mostrarPassword ? (
                    <EyeOff className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Eye className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              </div>
              {errores.password && (
                <p
                  id="login-password-error"
                  role="alert"
                  className="mt-1.5 text-xs font-medium text-rose-700 dark:text-rose-400"
                >
                  {errores.password}
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={enviando}
              className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-sky-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-sky-700 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400"
            >
              {enviando ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  <span>Ingresando...</span>
                </>
              ) : (
                <>
                  <LogIn className="h-4 w-4" aria-hidden="true" />
                  <span>Ingresar al sistema</span>
                </>
              )}
            </button>
          </form>
        </section>

        <div className="mt-5 rounded-2xl border border-slate-200 bg-white p-4 text-center dark:border-slate-800 dark:bg-slate-900">
          <p className="text-sm text-slate-600 dark:text-slate-300">
            ¿Deseas consultar el estado de una encomienda sin iniciar sesión?
          </p>
          <Link
            to="/rastrear"
            className="mt-2 inline-flex items-center justify-center gap-2 rounded-lg px-3 py-1.5 text-sm font-semibold text-sky-700 transition-colors hover:bg-sky-50 dark:text-sky-400 dark:hover:bg-sky-950/60"
          >
            <Search className="h-4 w-4" aria-hidden="true" />
            <span>Ir al portal público de rastreo</span>
          </Link>
        </div>
      </main>
    </div>
  )
}
