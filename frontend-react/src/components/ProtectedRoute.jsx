import { Loader2 } from 'lucide-react'
import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function ProtectedRoute({ soloAdmin = false, children }) {
  const { isAuthenticated, isAdmin, loading } = useAuth()
  const location = useLocation()

  if (loading) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="flex min-h-screen flex-col items-center justify-center gap-3 bg-slate-50 px-4 text-slate-700 dark:bg-slate-950 dark:text-slate-200"
      >
        <Loader2 className="h-8 w-8 animate-spin text-sky-600 dark:text-sky-400" aria-hidden="true" />
        <p className="text-sm font-medium">Verificando sesión en EnviaSCZ...</p>
      </div>
    )
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location }} />
  }

  if (soloAdmin && !isAdmin) {
    return <Navigate to="/dashboard" replace />
  }

  return children || <Outlet />
}
