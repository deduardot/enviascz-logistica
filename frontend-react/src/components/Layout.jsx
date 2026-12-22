import {
  AlertTriangle,
  LayoutDashboard,
  LogOut,
  MapPin,
  Package,
  Search,
  ShieldCheck,
  Users,
} from 'lucide-react'
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import ThemeToggle from './ThemeToggle'

const ENLACES_NAVEGACION = [
  { to: '/dashboard', etiqueta: 'Inicio', etiquetaCompleta: 'Dashboard', icono: LayoutDashboard, soloAdmin: false },
  { to: '/envios', etiqueta: 'Envíos', etiquetaCompleta: 'Envíos', icono: Package, soloAdmin: false },
  { to: '/clientes', etiqueta: 'Clientes', etiquetaCompleta: 'Clientes', icono: Users, soloAdmin: false },
  { to: '/incidencias', etiqueta: 'Alertas', etiquetaCompleta: 'Incidencias', icono: AlertTriangle, soloAdmin: false },
  { to: '/destinos', etiqueta: 'Destinos', etiquetaCompleta: 'Destinos y Tarifas', icono: MapPin, soloAdmin: true },
]

export default function Layout() {
  const { user, isAdmin, logout } = useAuth()
  const navigate = useNavigate()

  const enlacesVisibles = ENLACES_NAVEGACION.filter((item) => !item.soloAdmin || isAdmin)

  const manejarCerrarSesion = async () => {
    await logout()
    navigate('/login', { replace: true })
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <div className="flex min-h-screen">
        {/* Sidebar de escritorio */}
        <aside
          aria-label="Navegación principal"
          className="no-print hidden w-64 shrink-0 flex-col border-r border-slate-200 bg-white md:flex dark:border-slate-800 dark:bg-slate-900"
        >
          <div className="flex h-16 items-center gap-3 border-b border-slate-200 px-5 dark:border-slate-800">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-600 text-white shadow-sm">
              <Package className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <p className="truncate text-base font-bold tracking-tight text-slate-900 dark:text-white">
                EnviaSCZ
              </p>
              <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                Encomiendas Bolivia
              </p>
            </div>
          </div>

          <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
            {enlacesVisibles.map((item) => {
              const Icono = item.icono
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) =>
                    `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                      isActive
                        ? 'bg-sky-600 text-white shadow-sm dark:bg-sky-500 dark:text-slate-950'
                        : 'text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
                    }`
                  }
                >
                  <Icono className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span className="truncate">{item.etiquetaCompleta}</span>
                </NavLink>
              )
            })}

            <div className="pt-4">
              <Link
                to="/rastrear"
                className="flex items-center gap-3 rounded-xl border border-dashed border-slate-300 px-3 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:border-sky-500 hover:text-sky-700 dark:border-slate-700 dark:text-slate-300 dark:hover:border-sky-400 dark:hover:text-sky-300"
              >
                <Search className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="truncate">Portal de Rastreo</span>
              </Link>
            </div>
          </nav>

          <div className="border-t border-slate-200 p-4 dark:border-slate-800">
            <div className="mb-3 flex items-center gap-2.5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-200 text-sm font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                {user?.name?.charAt(0)?.toUpperCase() || 'U'}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                  {user?.name || 'Usuario'}
                </p>
                <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 capitalize dark:text-slate-400">
                  <ShieldCheck className="h-3.5 w-3.5 text-sky-600 dark:text-sky-400" aria-hidden="true" />
                  {user?.role === 'admin' ? 'Administrador' : 'Operador'}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <ThemeToggle className="flex-1" mostrarTexto />
              <button
                type="button"
                onClick={manejarCerrarSesion}
                aria-label="Cerrar sesión"
                title="Cerrar sesión"
                className="inline-flex items-center justify-center rounded-lg border border-rose-200 bg-rose-50 p-2 text-rose-700 transition-colors hover:bg-rose-100 dark:border-rose-900 dark:bg-rose-950/60 dark:text-rose-300 dark:hover:bg-rose-900/60"
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </aside>

        {/* Contenedor principal */}
        <div className="flex min-w-0 flex-1 flex-col">
          {/* Cabecera móvil */}
          <header className="no-print sticky top-0 z-30 flex h-14 items-center justify-between border-b border-slate-200 bg-white/95 px-3 backdrop-blur md:hidden dark:border-slate-800 dark:bg-slate-900/95">
            <Link to="/dashboard" className="flex min-w-0 items-center gap-2">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-sky-600 text-white">
                <Package className="h-4 w-4" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <span className="block truncate text-sm font-bold text-slate-900 dark:text-white">
                  EnviaSCZ
                </span>
                <span className="block truncate text-[11px] text-slate-500 dark:text-slate-400">
                  {user?.role === 'admin' ? 'Admin' : 'Operador'}
                </span>
              </div>
            </Link>

            <div className="flex shrink-0 items-center gap-1.5">
              <Link
                to="/rastrear"
                aria-label="Ir al portal público de rastreo"
                className="inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white p-2 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                <Search className="h-4 w-4" aria-hidden="true" />
              </Link>
              <ThemeToggle />
              <button
                type="button"
                onClick={manejarCerrarSesion}
                aria-label="Cerrar sesión"
                className="inline-flex items-center justify-center rounded-lg border border-rose-200 bg-rose-50 p-2 text-rose-700 hover:bg-rose-100 dark:border-rose-900 dark:bg-rose-950/60 dark:text-rose-300"
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </header>

          {/* Contenido de la ruta activa */}
          <main className="min-w-0 flex-1 px-3 py-4 pb-20 sm:px-6 sm:py-6 md:pb-8">
            <div className="mx-auto w-full max-w-7xl min-w-0">
              <Outlet />
            </div>
          </main>

          {/* Barra inferior móvil adaptada para 375px sin scroll horizontal */}
          <nav
            aria-label="Navegación móvil"
            className="no-print fixed right-0 bottom-0 left-0 z-30 border-t border-slate-200 bg-white/95 backdrop-blur md:hidden dark:border-slate-800 dark:bg-slate-900/95"
          >
            <div
              className="grid w-full"
              style={{ gridTemplateColumns: `repeat(${enlacesVisibles.length}, minmax(0, 1fr))` }}
            >
              {enlacesVisibles.map((item) => {
                const Icono = item.icono
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    className={({ isActive }) =>
                      `flex flex-col items-center justify-center gap-0.5 px-1 py-2 text-[11px] font-medium transition-colors ${
                        isActive
                          ? 'text-sky-700 dark:text-sky-400'
                          : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                      }`
                    }
                  >
                    <Icono className="h-5 w-5 shrink-0" aria-hidden="true" />
                    <span className="max-w-full truncate">{item.etiqueta}</span>
                  </NavLink>
                )
              })}
            </div>
          </nav>
        </div>
      </div>
    </div>
  )
}
