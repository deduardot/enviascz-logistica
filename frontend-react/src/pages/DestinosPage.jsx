import {
  CheckCircle2,
  Edit3,
  Loader2,
  MapPin,
  Plus,
  Search,
  Trash2,
  X,
  XCircle,
} from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import api from '../api/axios'
import Pagination from '../components/Pagination'
import ToastMessage from '../components/ToastMessage'
import { useAuth } from '../context/AuthContext'
import { formatearMonedaBs } from '../utils/formatoGuia'
import { extraerErroresApi, validarDestino } from '../utils/validacionesEnvio'

const DEPARTAMENTOS_BOLIVIA = [
  'Santa Cruz',
  'Cochabamba',
  'La Paz',
  'Tarija',
  'Chuquisaca',
  'Beni',
  'Oruro',
  'Potosí',
  'Pando',
]

const FORM_INICIAL = {
  departamento: 'Santa Cruz',
  localidad: '',
  tarifa_base: '',
  dias_estimados: '1',
  activo: true,
}

export default function DestinosPage() {
  const { isAdmin } = useAuth()
  const primerCampoRef = useRef(null)

  const [destinos, setDestinos] = useState([])
  const [meta, setMeta] = useState(null)
  const [cargando, setCargando] = useState(true)
  const [pagina, setPagina] = useState(1)
  const [recargaId, setRecargaId] = useState(0)

  const [busquedaInput, setBusquedaInput] = useState('')
  const [busquedaDebounced, setBusquedaDebounced] = useState('')
  const [toast, setToast] = useState({ mensaje: '', tipo: 'info' })

  // Modal crear/editar (solo admin)
  const [modalAbierto, setModalAbierto] = useState(false)
  const [destinoEditando, setDestinoEditando] = useState(null)
  const [form, setForm] = useState(FORM_INICIAL)
  const [errores, setErrores] = useState({})
  const [guardando, setGuardando] = useState(false)

  // Modal eliminar (solo admin)
  const [destinoEliminar, setDestinoEliminar] = useState(null)
  const [eliminando, setEliminando] = useState(false)

  useEffect(() => {
    const timer = setTimeout(() => {
      setBusquedaDebounced(busquedaInput.trim())
      setPagina(1)
    }, 300)

    return () => clearTimeout(timer)
  }, [busquedaInput])

  useEffect(() => {
    let activo = true
    const params = { page: pagina }
    if (busquedaDebounced) {
      params.search = busquedaDebounced
    }

    api
      .get('/destinos', { params })
      .then((response) => {
        if (!activo) {
          return
        }
        setDestinos(response.data?.data ?? [])
        setMeta(response.data?.meta ?? null)
      })
      .catch((error) => {
        if (!activo) {
          return
        }
        const { mensajeGeneral } = extraerErroresApi(error)
        setToast({ mensaje: mensajeGeneral, tipo: 'error' })
      })
      .finally(() => {
        if (activo) {
          setCargando(false)
        }
      })

    return () => {
      activo = false
    }
  }, [pagina, busquedaDebounced, recargaId])

  useEffect(() => {
    const manejarEscape = (evento) => {
      if (evento.key !== 'Escape') {
        return
      }
      if (modalAbierto) {
        setModalAbierto(false)
      }
      if (destinoEliminar) {
        setDestinoEliminar(null)
      }
    }

    window.addEventListener('keydown', manejarEscape)
    return () => window.removeEventListener('keydown', manejarEscape)
  }, [modalAbierto, destinoEliminar])

  const abrirModalCrear = () => {
    if (!isAdmin) {
      return
    }
    setDestinoEditando(null)
    setForm(FORM_INICIAL)
    setErrores({})
    setModalAbierto(true)
    setTimeout(() => primerCampoRef.current?.focus(), 0)
  }

  const abrirModalEditar = (destino) => {
    if (!isAdmin) {
      return
    }
    setDestinoEditando(destino)
    setForm({
      departamento: destino.departamento || 'Santa Cruz',
      localidad: destino.localidad || '',
      tarifa_base: String(destino.tarifa_base ?? ''),
      dias_estimados: String(destino.dias_estimados ?? '1'),
      activo: Boolean(destino.activo),
    })
    setErrores({})
    setModalAbierto(true)
    setTimeout(() => primerCampoRef.current?.focus(), 0)
  }

  const actualizarCampo = (campo, valor) => {
    setForm((prev) => ({ ...prev, [campo]: valor }))
    if (errores[campo]) {
      setErrores((prev) => ({ ...prev, [campo]: '' }))
    }
  }

  const manejarGuardar = async (evento) => {
    evento.preventDefault()
    if (!isAdmin) {
      return
    }

    const erroresLocales = validarDestino({
      ...form,
      dias_estimados: Number(form.dias_estimados),
    })
    if (Object.keys(erroresLocales).length > 0) {
      setErrores(erroresLocales)
      return
    }

    setGuardando(true)
    setErrores({})

    const payload = {
      departamento: form.departamento.trim(),
      localidad: form.localidad.trim(),
      tarifa_base: Number(form.tarifa_base),
      dias_estimados: Number(form.dias_estimados),
      activo: Boolean(form.activo),
    }

    try {
      if (destinoEditando) {
        await api.put(`/destinos/${destinoEditando.id}`, payload)
        setToast({ mensaje: 'Destino actualizado correctamente.', tipo: 'exito' })
      } else {
        await api.post('/destinos', payload)
        setToast({ mensaje: 'Destino creado correctamente.', tipo: 'exito' })
      }

      setModalAbierto(false)
      setCargando(true)
      setRecargaId((n) => n + 1)
    } catch (error) {
      const { errores: erroresServidor, mensajeGeneral } = extraerErroresApi(error)
      setErrores(erroresServidor)
      if (Object.keys(erroresServidor).length === 0) {
        setToast({ mensaje: mensajeGeneral, tipo: 'error' })
      }
    } finally {
      setGuardando(false)
    }
  }

  const confirmarEliminar = async () => {
    if (!isAdmin || !destinoEliminar) {
      return
    }

    setEliminando(true)
    try {
      await api.delete(`/destinos/${destinoEliminar.id}`)
      setToast({
        mensaje: `Destino ${destinoEliminar.departamento} — ${destinoEliminar.localidad} eliminado correctamente.`,
        tipo: 'exito',
      })
      setDestinoEliminar(null)
      setCargando(true)
      setRecargaId((n) => n + 1)
    } catch (error) {
      const { errores: erroresServidor, mensajeGeneral } = extraerErroresApi(error)
      setToast({
        mensaje: erroresServidor.destino || mensajeGeneral,
        tipo: 'error',
      })
      setDestinoEliminar(null)
    } finally {
      setEliminando(false)
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            Destinos y Tarifas Base
          </h1>
          <p className="mt-0.5 text-sm text-slate-600 dark:text-slate-400">
            {isAdmin
              ? 'Administra las rutas interdepartamentales y provinciales junto a sus tarifas base.'
              : 'Consulta de destinos activos y tarifas vigentes.'}
          </p>
        </div>

        {isAdmin && (
          <button
            type="button"
            onClick={abrirModalCrear}
            className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-sky-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-sky-700 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Nuevo Destino</span>
          </button>
        )}
      </div>

      {toast.mensaje && (
        <ToastMessage
          mensaje={toast.mensaje}
          tipo={toast.tipo}
          onClose={() => setToast({ mensaje: '', tipo: 'info' })}
        />
      )}

      {/* Buscador */}
      <section
        aria-label="Buscar destinos"
        className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="relative max-w-md">
          <label htmlFor="destinos-search" className="sr-only">
            Buscar destino por departamento o localidad
          </label>
          <Search
            className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            id="destinos-search"
            type="search"
            value={busquedaInput}
            onChange={(e) => setBusquedaInput(e.target.value)}
            placeholder="Buscar departamento o localidad..."
            className="min-h-10 w-full rounded-xl border border-slate-300 bg-white py-2 pr-3 pl-9 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
          />
        </div>
      </section>

      {cargando ? (
        <div
          role="status"
          aria-live="polite"
          className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-slate-200 bg-white py-14 dark:border-slate-800 dark:bg-slate-900"
        >
          <Loader2 className="h-7 w-7 animate-spin text-sky-600 dark:text-sky-400" aria-hidden="true" />
          <p className="text-sm text-slate-600 dark:text-slate-400">Cargando destinos...</p>
        </div>
      ) : destinos.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-4 py-12 text-center dark:border-slate-700 dark:bg-slate-900">
          <MapPin className="mx-auto h-10 w-10 text-slate-400" aria-hidden="true" />
          <h2 className="mt-3 text-base font-bold text-slate-900 dark:text-white">
            No se encontraron destinos
          </h2>
        </div>
      ) : (
        <>
          {/* Tabla escritorio */}
          <div className="hidden overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs md:block dark:border-slate-800 dark:bg-slate-900">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold tracking-wide text-slate-600 uppercase dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-400">
                  <tr>
                    <th className="px-4 py-3">Departamento</th>
                    <th className="px-4 py-3">Localidad</th>
                    <th className="px-4 py-3">Tarifa Base</th>
                    <th className="px-4 py-3">Días Estimados</th>
                    <th className="px-4 py-3">Estado</th>
                    {isAdmin && <th className="px-4 py-3 text-right">Acciones</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {destinos.map((destino) => (
                    <tr
                      key={destino.id}
                      className="transition-colors hover:bg-slate-50/80 dark:hover:bg-slate-800/40"
                    >
                      <td className="px-4 py-3.5 font-semibold text-slate-900 dark:text-white">
                        {destino.departamento}
                      </td>
                      <td className="px-4 py-3.5 text-slate-700 dark:text-slate-300">
                        {destino.localidad}
                      </td>
                      <td className="px-4 py-3.5 font-bold text-sky-700 dark:text-sky-400">
                        {formatearMonedaBs(destino.tarifa_base)}
                      </td>
                      <td className="px-4 py-3.5 text-slate-700 dark:text-slate-300">
                        {destino.dias_estimados} {destino.dias_estimados === 1 ? 'día' : 'días'}
                      </td>
                      <td className="px-4 py-3.5">
                        {destino.activo ? (
                          <span className="inline-flex items-center gap-1 rounded-full border border-emerald-300 bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-200">
                            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Activo</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full border border-slate-300 bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
                            <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Inactivo</span>
                          </span>
                        )}
                      </td>
                      {isAdmin && (
                        <td className="px-4 py-3.5">
                          <div className="flex justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => abrirModalEditar(destino)}
                              aria-label={`Editar destino ${destino.localidad}`}
                              className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                            >
                              <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Editar</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setDestinoEliminar(destino)}
                              aria-label={`Eliminar destino ${destino.localidad}`}
                              className="inline-flex items-center justify-center rounded-lg border border-rose-300 bg-rose-50 p-1.5 text-rose-700 hover:bg-rose-100 dark:border-rose-900 dark:bg-rose-950/60 dark:text-rose-300"
                            >
                              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Tarjetas móvil 375px */}
          <div className="space-y-3 md:hidden">
            {destinos.map((destino) => (
              <article
                key={destino.id}
                className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                      {destino.departamento} — {destino.localidad}
                    </h2>
                    <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
                      Entrega estimada: {destino.dias_estimados}{' '}
                      {destino.dias_estimados === 1 ? 'día hábil' : 'días hábiles'}
                    </p>
                  </div>
                  <span className="text-sm font-extrabold text-sky-700 dark:text-sky-400">
                    {formatearMonedaBs(destino.tarifa_base)}
                  </span>
                </div>

                <div className="mt-2.5 flex items-center justify-between">
                  {destino.activo ? (
                    <span className="inline-flex items-center gap-1 rounded-full border border-emerald-300 bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-200">
                      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Activo</span>
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-full border border-slate-300 bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
                      <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Inactivo</span>
                    </span>
                  )}
                </div>

                {isAdmin && (
                  <div className="mt-3 grid grid-cols-2 gap-2 border-t border-slate-200 pt-3 dark:border-slate-800">
                    <button
                      type="button"
                      onClick={() => abrirModalEditar(destino)}
                      className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                    >
                      <Edit3 className="h-4 w-4" aria-hidden="true" />
                      <span>Editar</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setDestinoEliminar(destino)}
                      className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl border border-rose-300 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 dark:border-rose-900 dark:bg-rose-950/60 dark:text-rose-300"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                      <span>Eliminar</span>
                    </button>
                  </div>
                )}
              </article>
            ))}
          </div>

          <Pagination
            meta={meta}
            onPageChange={(nuevaPagina) => {
              setPagina(nuevaPagina)
              setCargando(true)
            }}
          />
        </>
      )}

      {/* Modal Crear / Editar Destino (solo admin) */}
      {isAdmin && modalAbierto && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-destino-titulo"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-xs"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setModalAbierto(false)
            }
          }}
        >
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between gap-3">
              <h2 id="modal-destino-titulo" className="text-lg font-bold text-slate-900 dark:text-white">
                {destinoEditando ? 'Editar Destino' : 'Nuevo Destino'}
              </h2>
              <button
                type="button"
                onClick={() => setModalAbierto(false)}
                aria-label="Cerrar formulario"
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={manejarGuardar} noValidate className="mt-4 space-y-4">
              <div>
                <label
                  htmlFor="destino-departamento"
                  className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-200"
                >
                  Departamento *
                </label>
                <select
                  ref={primerCampoRef}
                  id="destino-departamento"
                  value={form.departamento}
                  onChange={(e) => actualizarCampo('departamento', e.target.value)}
                  className="min-h-10 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                >
                  {DEPARTAMENTOS_BOLIVIA.map((dep) => (
                    <option key={dep} value={dep}>
                      {dep}
                    </option>
                  ))}
                </select>
                {errores.departamento && (
                  <p role="alert" className="mt-1 text-xs font-medium text-rose-700 dark:text-rose-400">
                    {errores.departamento}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="destino-localidad"
                  className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-200"
                >
                  Localidad / Provincia *
                </label>
                <input
                  id="destino-localidad"
                  type="text"
                  value={form.localidad}
                  onChange={(e) => actualizarCampo('localidad', e.target.value)}
                  placeholder="Ej. Montero, Cercado, El Alto"
                  className="min-h-10 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                />
                {errores.localidad && (
                  <p role="alert" className="mt-1 text-xs font-medium text-rose-700 dark:text-rose-400">
                    {errores.localidad}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="destino-tarifa"
                    className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-200"
                  >
                    Tarifa base (Bs.) *
                  </label>
                  <input
                    id="destino-tarifa"
                    type="number"
                    step="0.50"
                    min="1"
                    value={form.tarifa_base}
                    onChange={(e) => actualizarCampo('tarifa_base', e.target.value)}
                    placeholder="35.00"
                    className="min-h-10 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                  />
                  {errores.tarifa_base && (
                    <p role="alert" className="mt-1 text-xs font-medium text-rose-700 dark:text-rose-400">
                      {errores.tarifa_base}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="destino-dias"
                    className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-200"
                  >
                    Días estimados *
                  </label>
                  <input
                    id="destino-dias"
                    type="number"
                    min="1"
                    max="30"
                    value={form.dias_estimados}
                    onChange={(e) => actualizarCampo('dias_estimados', e.target.value)}
                    className="min-h-10 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                  />
                  {errores.dias_estimados && (
                    <p role="alert" className="mt-1 text-xs font-medium text-rose-700 dark:text-rose-400">
                      {errores.dias_estimados}
                    </p>
                  )}
                </div>
              </div>

              <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-medium text-slate-800 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-200">
                <input
                  type="checkbox"
                  checked={form.activo}
                  onChange={(e) => actualizarCampo('activo', e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-sky-600"
                />
                <span>Destino habilitado para nuevos despachos</span>
              </label>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalAbierto(false)}
                  className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={guardando}
                  className="inline-flex items-center gap-2 rounded-xl bg-sky-600 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-700 disabled:opacity-60 dark:bg-sky-500 dark:text-slate-950"
                >
                  {guardando && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                  <span>{destinoEditando ? 'Guardar cambios' : 'Crear destino'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Confirmar Eliminación (solo admin) */}
      {isAdmin && destinoEliminar && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-eliminar-destino-titulo"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-xs"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setDestinoEliminar(null)
            }
          }}
        >
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl dark:border-slate-800 dark:bg-slate-900">
            <h2 id="modal-eliminar-destino-titulo" className="text-lg font-bold text-slate-900 dark:text-white">
              Eliminar destino
            </h2>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
              ¿Deseas eliminar el destino{' '}
              <strong className="text-slate-900 dark:text-white">
                {destinoEliminar.departamento} — {destinoEliminar.localidad}
              </strong>
              ? Si tiene envíos asociados, el sistema te recomendará desactivarlo en su lugar.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDestinoEliminar(null)}
                className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={confirmarEliminar}
                disabled={eliminando}
                className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700 disabled:opacity-60"
              >
                {eliminando && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                <span>Eliminar</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
