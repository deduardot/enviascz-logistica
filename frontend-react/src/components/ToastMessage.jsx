import { AlertCircle, AlertTriangle, CheckCircle2, Info, X } from 'lucide-react'

const ESTILOS_TIPO = {
  exito: {
    icono: CheckCircle2,
    clases:
      'border-emerald-300 bg-emerald-50 text-emerald-950 dark:border-emerald-800 dark:bg-emerald-950/90 dark:text-emerald-100',
    role: 'status',
  },
  error: {
    icono: AlertCircle,
    clases:
      'border-rose-300 bg-rose-50 text-rose-950 dark:border-rose-800 dark:bg-rose-950/90 dark:text-rose-100',
    role: 'alert',
  },
  advertencia: {
    icono: AlertTriangle,
    clases:
      'border-amber-300 bg-amber-50 text-amber-950 dark:border-amber-800 dark:bg-amber-950/90 dark:text-amber-100',
    role: 'alert',
  },
  info: {
    icono: Info,
    clases:
      'border-sky-300 bg-sky-50 text-sky-950 dark:border-sky-800 dark:bg-sky-950/90 dark:text-sky-100',
    role: 'status',
  },
}

export default function ToastMessage({ mensaje, tipo = 'info', onClose, className = '' }) {
  if (!mensaje) {
    return null
  }

  const configuracion = ESTILOS_TIPO[tipo] || ESTILOS_TIPO.info
  const Icono = configuracion.icono

  return (
    <div
      role={configuracion.role}
      aria-live={configuracion.role === 'alert' ? 'assertive' : 'polite'}
      className={`no-print flex items-start justify-between gap-3 rounded-xl border px-4 py-3 text-sm shadow-sm ${configuracion.clases} ${className}`}
    >
      <div className="flex items-start gap-2.5">
        <Icono className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
        <p className="font-medium leading-snug">{mensaje}</p>
      </div>

      {onClose && (
        <button
          type="button"
          onClick={onClose}
          aria-label="Cerrar notificación"
          className="rounded-md p-1 opacity-80 transition-opacity hover:opacity-100"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      )}
    </div>
  )
}
