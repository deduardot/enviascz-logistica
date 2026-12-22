import { Loader2 } from 'lucide-react'
import { lazy, Suspense } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import Layout from './components/Layout'
import ProtectedRoute from './components/ProtectedRoute'
import { AuthProvider } from './context/AuthContext'
import { ThemeProvider } from './context/ThemeContext'

const LoginPage = lazy(() => import('./pages/LoginPage'))
const RastreoPublicoPage = lazy(() => import('./pages/RastreoPublicoPage'))
const DashboardPage = lazy(() => import('./pages/DashboardPage'))
const EnviosPage = lazy(() => import('./pages/EnviosPage'))
const EnvioDetallePage = lazy(() => import('./pages/EnvioDetallePage'))
const ClientesPage = lazy(() => import('./pages/ClientesPage'))
const DestinosPage = lazy(() => import('./pages/DestinosPage'))
const IncidenciasPage = lazy(() => import('./pages/IncidenciasPage'))

function CargandoRuta() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex min-h-[50vh] flex-col items-center justify-center gap-3 px-4 text-slate-600 dark:text-slate-300"
    >
      <Loader2 className="h-7 w-7 animate-spin text-sky-600 dark:text-sky-400" aria-hidden="true" />
      <span className="text-sm font-medium">Cargando vista...</span>
    </div>
  )
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <BrowserRouter>
          <Suspense fallback={<CargandoRuta />}>
            <Routes>
              {/* Rutas públicas */}
              <Route path="/login" element={<LoginPage />} />
              <Route path="/rastrear" element={<RastreoPublicoPage />} />
              <Route path="/rastrear/:codigoGuia" element={<RastreoPublicoPage />} />

              {/* Rutas autenticadas */}
              <Route element={<ProtectedRoute />}>
                <Route element={<Layout />}>
                  <Route path="/dashboard" element={<DashboardPage />} />
                  <Route path="/envios" element={<EnviosPage />} />
                  <Route path="/envios/:id" element={<EnvioDetallePage />} />
                  <Route path="/clientes" element={<ClientesPage />} />
                  <Route path="/incidencias" element={<IncidenciasPage />} />

                  {/* Ruta exclusiva de administrador */}
                  <Route element={<ProtectedRoute soloAdmin />}>
                    <Route path="/destinos" element={<DestinosPage />} />
                  </Route>
                </Route>
              </Route>

              {/* Redirección por defecto */}
              <Route path="/" element={<Navigate to="/dashboard" replace />} />
              <Route path="*" element={<Navigate to="/dashboard" replace />} />
            </Routes>
          </Suspense>
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  )
}
