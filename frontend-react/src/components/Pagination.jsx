import { ChevronLeft, ChevronRight } from 'lucide-react'

export default function Pagination({ meta, onPageChange }) {
  if (!meta || meta.last_page <= 1) {
    return null
  }

  const { current_page: paginaActual, last_page: ultimaPagina, total, from, to } = meta

  return (
    <nav
      aria-label="Paginación de resultados"
      className="no-print mt-4 flex flex-col items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm sm:flex-row dark:border-slate-800 dark:bg-slate-900"
    >
      <p className="text-slate-600 dark:text-slate-300">
        Mostrando{' '}
        <span className="font-semibold text-slate-900 dark:text-white">{from ?? 0}</span> a{' '}
        <span className="font-semibold text-slate-900 dark:text-white">{to ?? 0}</span> de{' '}
        <span className="font-semibold text-slate-900 dark:text-white">{total ?? 0}</span> registros
      </p>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => onPageChange(paginaActual - 1)}
          disabled={paginaActual <= 1}
          aria-label="Página anterior"
          className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-medium text-slate-700 transition-colors hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
        >
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          <span>Anterior</span>
        </button>

        <span
          aria-current="page"
          className="px-2 text-xs font-semibold text-slate-700 sm:text-sm dark:text-slate-200"
        >
          Página {paginaActual} de {ultimaPagina}
        </span>

        <button
          type="button"
          onClick={() => onPageChange(paginaActual + 1)}
          disabled={paginaActual >= ultimaPagina}
          aria-label="Página siguiente"
          className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-medium text-slate-700 transition-colors hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
        >
          <span>Siguiente</span>
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </nav>
  )
}
