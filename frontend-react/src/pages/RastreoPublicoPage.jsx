import { Link } from 'react-router-dom'

export default function RastreoPublicoPage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-2xl flex-col justify-center px-4 py-10">
      <section className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        <h1 className="text-xl font-bold text-slate-900 dark:text-white">
          Portal Público de Rastreo
        </h1>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
          Vista en construcción — consulta pública de encomiendas por código de guía.
        </p>
        <Link
          to="/login"
          className="mt-4 inline-block text-sm font-semibold text-sky-700 hover:underline dark:text-sky-400"
        >
          Volver al inicio de sesión
        </Link>
      </section>
    </main>
  )
}
