import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Loader2,
  Plus,
  ShieldCheck,
  X,
} from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import api from '../api/axios'
import Pagination from '../components/Pagination'
import ToastMessage from '../components/ToastMessage'
import { useAuth } from '../context/AuthContext'
import { formatearFechaBolivia } from '../utils/formatoGuia'
import { extraerErroresApi } from '../utils/validacionesEnvio'

const TIPOS_INCIDENCIA = {
  danio: 'Daño en paquete',
  extravio: 'Extravío',
  retraso: 'Retraso en ruta',
  direccion_incorrecta: 'Dirección incorrecta',
}

const RESOLUCION_META = {
  abierta: {
    etiqueta: 'Abierta',
    icono: AlertCircle,
    clases:
      'bg-rose-100 text-rose-900 border-rose-300 dark:bg-rose-950/80 dark:text-rose-200 dark:border-rose-800',
  },
  en_revision: {
    etiqueta: 'En revisión',
    icono: Clock,
    clases:
      'bg-amber-100 text-amber-900 border-amber-300 dark:bg-amber-950/80 dark:text-amber-200 dark:border-amber-800',
  },
  resuelta: {
    etiqueta: 'Resuelta',
    icono: CheckCircle2,
    clases:
      'bg-emerald-100 text-emerald-900 border-emerald-300 dark:bg-emerald-950/80 dark:text-emerald-200 dark:border-emerald-800',
  },
}

export default function IncidenciasPage() {
  const { isAdmin } = useAuth()
  const primerCampoReporteRef = useRef(null)

  const [incidencias, setIncidencias] = useState([])
  const [enviosOpciones, setEnviosOpciones] = useState([])
  const [meta, setMeta] = useState(null)
  const [cargando, setCargando] = useState(true)
  const [pagina, setPagina] = useState(1)
  const [recargaId, setRecargaId] = useState(0)

  const [filtroEstado, setFiltroEstado] = useState('')
  const [filtroTipo, setFiltroTipo] = useState('')
  const [toast, setToast] = useState({ mensaje: '', tipo: 'info' })

  // Modal reportar incidencia (todos los usuarios autenticados)
  const [modalReporteAbierto, setModalReporteAbierto] = useState(false)
  const [formReporte, setFormReporte] = useState({ envio_id: '', tipo: 'retraso', descripcion: '' })
  const [erroresReporte, setErroresReporte] = useState({})
  const [guardandoReporte, setGuardandoReporte] = useState(false)

  // Modal resolver incidencia (solo admin)
  const [incidenciaResolviendo, setIncidenciaResolviendo] = useState(null)
  const [formResolucion, setFormResolucion] = useState({ estado_resolucion: 'en_revision', resolucion: '' })
  const [erroresResolucion, setErroresResolucion] = useState({})
  const [guardandoResolucion, setGuardandoResolucion] = useState(false)

  useEffect(() => {
    let activo = true
    const params = { page: pagina }
    if (filtroEstado) {
      params.estado_resolucion = filtroEstado
    }
    if (filtroTipo) {
      params.tipo = filtroTipo
    }

    api
      .get('/incidencias', { params })
      .then((response) => {
        if (!activo) {
          return
        }
        setIncidencias(response.data?.data ?? [])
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
  }, [pagina, filtroEstado, filtroTipo, recargaId])

  useEffect(() => {
    let activo = true
    api
      .get('/envios', { params: { page: 1 } })
      .then((response) => {
        if (activo) {
          setEnviosOpciones(response.data?.data ?? [])
        }
      })
      .catch(() => {
        // Silencioso; se puede reintentar al abrir modal
      })

    return () => {
      activo = false
    }
  }, [recargaId])

  useEffect(() => {
    const manejarEscape = (evento) => {
      if (evento.key !== 'Escape') {
        return
      }
      if (modalReporteAbierto) {
        setModalReporteAbierto(false)
      }
      if (incidenciaResolviendo) {
        setIncidenciaResolviendo(null)
      }
    }

    window.addEventListener('keydown', manejarEscape)
    return () => window.removeEventListener('keydown', manejarEscape)
  }, [modalReporteAbierto, incidenciaResolviendo])

  const abrirModalReporte = () => {
    setFormReporte({
      envio_id: enviosOpciones[0] ? String(enviosOpciones[0].id) : '',
      tipo: 'retraso',
      descripcion: '',
    })
    setErroresReporte({})
    setModalReporteAbierto(true)
    setTimeout(() => primerCampoReporteRef.current?.focus(), 0)
  }

  const manejarRegistrarIncidencia = async (evento) => {
    evento.preventDefault()

    const erroresLocales = {}
    if (!formReporte.envio_id) {
      erroresLocales.envio_id = 'Seleccione el envío afectado.'
    }
    if (!formReporte.tipo) {
      erroresLocales.tipo = 'Seleccione el tipo de incidencia.'
    }
    if (formReporte.descripcion.trim().length < 5) {
      erroresLocales.descripcion = 'Ingrese una descripción de al menos 5 caracteres.'
    }

    if (Object.keys(erroresLocales).length > 0) {
      setErroresReporte(erroresLocales)
      return
    }

    setGuardandoReporte(true)
    setErroresReporte({})

    try {
      await api.post('/incidencias', {
        envio_id: Number(formReporte.envio_id),
        tipo: formReporte.tipo,
        descripcion: formReporte.descripcion.trim(),
      })

      setModalReporteAbierto(false)
      setToast({ mensaje: 'Incidencia reportada correctamente.', tipo: 'exito' })
      setCargando(true)
      setRecargaId((n) => n + 1)
    } catch (error) {
      const { errores, mensajeGeneral } = extraerErroresApi(error)
      setErroresReporte(errores)
      if (Object.keys(errores).length === 0) {
        setToast({ mensaje: mensajeGeneral, tipo: 'error' })
      }
    } finally {
      setGuardandoReporte(false)
    }
  }

  const abrirModalResolucion = (incidencia) => {
    if (!isAdmin) {
      return
    }
    setIncidenciaResolviendo(incidencia)
    setFormResolucion({
      estado_resolucion:
        incidencia.estado_resolucion === 'abierta' ? 'en_revision' : incidencia.estado_resolucion,
      resolucion: incidencia.resolucion || '',
    })
    setErroresResolucion({})
  }

  const manejarResolverIncidencia = async (evento) => {
    evento.preventDefault()
    if (!isAdmin || !incidenciaResolviendo) {
      return
    }

    const erroresLocales = {}
    if (!formResolucion.estado_resolucion) {
      erroresLocales.estado_resolucion = 'Seleccione el estado de resolución.'
    }
    if (formResolucion.estado_resolucion === 'resuelta' && !formResolucion.resolucion.trim()) {
      erroresLocales.resolucion = 'Debe ingresar el detalle de la resolución al cerrar la incidencia.'
    }

    if (Object.keys(erroresLocales).length > 0) {
      setErroresResolucion(erroresLocales)
      return
    }

    setGuardandoResolucion(true)
    setErroresResolucion({})

    try {
      await api.patch(`/incidencias/${incidenciaResolviendo.id}`, {
        estado_resolucion: formResolucion.estado_resolucion,
        resolucion: formResolucion.resolucion.trim() || null,
      })

      setIncidenciaResolviendo(null)
      setToast({ mensaje: 'Estado de incidencia actualizado correctamente.', tipo: 'exito' })
      setCargando(true)
      setRecargaId((n) => n + 1)
    } catch (error) {
      const { errores, mensajeGeneral } = extraerErroresApi(error)
      setErroresResolucion(errores)
      if (Object.keys(errores).length === 0) {
        setToast({ mensaje: mensajeGeneral, tipo: 'error' })
      }
    } finally {
      setGuardandoResolucion(false)
    }
  }

  const renderBadgeResolucion = (estado) => {
    const metaEstado = RESOLUCION_META[estado] || RESOLUCION_META.abierta
    const Icono = metaEstado.icono
    return (
      <span
        className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ${metaEstado.clases}`}
      >
        <Icono className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>{metaEstado.etiqueta}</span>
      </span>
    )
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            Incidencias Operativas
          </h1>
          <p className="mt-0.5 text-sm text-slate-600 dark:text-slate-400">
            Registro y seguimiento de novedades en ruta o entrega.
          </p>
        </div>

        <button
          type="button"
          onClick={abrirModalReporte}
          className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-amber-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-amber-700 dark:bg-amber-500 dark:text-slate-950 dark:hover:bg-amber-400"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Reportar Incidencia</span>
        </button>
      </div>

      {toast.mensaje && (
        <ToastMessage
          mensaje={toast.mensaje}
          tipo={toast.tipo}
          onClose={() => setToast({ mensaje: '', tipo: 'info' })}
        />
      )}

      {/* Filtros */}
      <section
        aria-label="Filtros de incidencias"
        className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:max-w-xl">
          <div>
            <label htmlFor="incidencias-filtro-estado" className="sr-only">
              Filtrar por estado de resolución
            </label>
            <select
              id="incidencias-filtro-estado"
              value={filtroEstado}
              onChange={(e) => {
                setFiltroEstado(e.target.value)
                setPagina(1)
                setCargando(true)
              }}
              className="min-h-10 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            >
              <option value="">Todos los estados</option>
              <option value="abierta">Abiertas</option>
              <option value="en_revision">En revisión</option>
              <option value="resuelta">Resueltas</option>
            </select>
          </div>

          <div>
            <label htmlFor="incidencias-filtro-tipo" className="sr-only">
              Filtrar por tipo de incidencia
            </label>
            <select
              id="incidencias-filtro-tipo"
              value={filtroTipo}
              onChange={(e) => {
                setFiltroTipo(e.target.value)
                setPagina(1)
                setCargando(true)
              }}
              className="min-h-10 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            >
              <option value="">Todos los tipos</option>
              {Object.entries(TIPOS_INCIDENCIA).map(([valor, etiqueta]) => (
                <option key={valor} value={valor}>
                  {etiqueta}
                </option>
              ))}
            </select>
          </div>
        </div>
      </section>

      {cargando ? (
        <div
          role="status"
          aria-live="polite"
          className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-slate-200 bg-white py-14 dark:border-slate-800 dark:bg-slate-900"
        >
          <Loader2 className="h-7 w-7 animate-spin text-sky-600 dark:text-sky-400" aria-hidden="true" />
          <p className="text-sm text-slate-600 dark:text-slate-400">Cargando incidencias...</p>
        </div>
      ) : incidencias.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-4 py-12 text-center dark:border-slate-700 dark:bg-slate-900">
          <AlertTriangle className="mx-auto h-10 w-10 text-slate-400" aria-hidden="true" />
          <h2 className="mt-3 text-base font-bold text-slate-900 dark:text-white">
            Sin incidencias registradas
          </h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            No existen reportes para los filtros seleccionados.
          </p>
        </div>
      ) : (
        <>
          {/* Tabla escritorio */}
          <div className="hidden overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs md:block dark:border-slate-800 dark:bg-slate-900">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold tracking-wide text-slate-600 uppercase dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-400">
                  <tr>
                    <th className="px-4 py-3">Guía</th>
                    <th className="px-4 py-3">Tipo y Descripción</th>
                    <th className="px-4 py-3">Reportado</th>
                    <th className="px-4 py-3">Estado</th>
                    {isAdmin && <th className="px-4 py-3 text-right">Gestión</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {incidencias.map((inc) => (
                    <tr
                      key={inc.id}
                      className="transition-colors hover:bg-slate-50/80 dark:hover:bg-slate-800/40"
                    >
                      <td className="px-4 py-3.5 align-top">
                        <span className="font-mono text-sm font-bold text-slate-900 dark:text-white">
                          {inc.envio?.codigo_guia || `#${inc.envio_id}`}
                        </span>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {inc.envio?.destinatario_nombre || ''}
                        </p>
                      </td>
                      <td className="px-4 py-3.5 align-top">
                        <p className="font-semibold text-slate-900 dark:text-white">
                          {TIPOS_INCIDENCIA[inc.tipo] || inc.tipo}
                        </p>
                        <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
                          {inc.descripcion}
                        </p>
                        {inc.resolucion && (
                          <p className="mt-1.5 rounded-lg bg-emerald-50 px-2.5 py-1.5 text-xs text-emerald-950 dark:bg-emerald-950/50 dark:text-emerald-200">
                            <strong>Resolución:</strong> {inc.resolucion}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3.5 align-top text-xs text-slate-600 dark:text-slate-400">
                        <p className="font-medium text-slate-800 dark:text-slate-200">
                          {inc.usuario?.name || 'Operador'}
                        </p>
                        <p>{formatearFechaBolivia(inc.created_at)}</p>
                      </td>
                      <td className="px-4 py-3.5 align-top">
                        {renderBadgeResolucion(inc.estado_resolucion)}
                      </td>
                      {isAdmin && (
                        <td className="px-4 py-3.5 align-top text-right">
                          <button
                            type="button"
                            onClick={() => abrirModalResolucion(inc)}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-sky-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-sky-700 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400"
                          >
                            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Gestionar</span>
                          </button>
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
            {incidencias.map((inc) => (
              <article
                key={inc.id}
                className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono text-sm font-extrabold text-slate-900 dark:text-white">
                    {inc.envio?.codigo_guia || `#${inc.envio_id}`}
                  </span>
                  {renderBadgeResolucion(inc.estado_resolucion)}
                </div>

                <p className="mt-2 text-sm font-bold text-slate-900 dark:text-white">
                  {TIPOS_INCIDENCIA[inc.tipo] || inc.tipo}
                </p>
                <p className="mt-1 break-words text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                  {inc.descripcion}
                </p>

                {inc.resolucion && (
                  <p className="mt-2 rounded-lg bg-emerald-50 p-2.5 text-xs text-emerald-950 dark:bg-emerald-950/50 dark:text-emerald-200">
                    <strong>Resolución:</strong> {inc.resolucion}
                  </p>
                )}

                <p className="mt-2 text-[11px] text-slate-500 dark:text-slate-400">
                  {inc.usuario?.name || 'Operador'} · {formatearFechaBolivia(inc.created_at)}
                </p>

                {isAdmin && (
                  <div className="mt-3 border-t border-slate-200 pt-3 dark:border-slate-800">
                    <button
                      type="button"
                      onClick={() => abrirModalResolucion(inc)}
                      className="inline-flex min-h-10 w-full items-center justify-center gap-1.5 rounded-xl bg-sky-600 px-3 py-2 text-xs font-semibold text-white dark:bg-sky-500 dark:text-slate-950"
                    >
                      <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                      <span>Actualizar / Resolver</span>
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

      {/* Modal Reportar Incidencia */}
      {modalReporteAbierto && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-reportar-inc-titulo"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-xs"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setModalReporteAbierto(false)
            }
          }}
        >
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between gap-3">
              <h2 id="modal-reportar-inc-titulo" className="text-lg font-bold text-slate-900 dark:text-white">
                Reportar Nueva Incidencia
              </h2>
              <button
                type="button"
                onClick={() => setModalReporteAbierto(false)}
                aria-label="Cerrar modal"
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={manejarRegistrarIncidencia} noValidate className="mt-4 space-y-4">
              <div>
                <label
                  htmlFor="inc-envio-select"
                  className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-200"
                >
                  Envío afectado *
                </label>
                <select
                  ref={primerCampoReporteRef}
                  id="inc-envio-select"
                  value={formReporte.envio_id}
                  onChange={(e) => setFormReporte((prev) => ({ ...prev, envio_id: e.target.value }))}
                  className="min-h-10 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                >
                  <option value="">Seleccione un envío...</option>
                  {enviosOpciones.map((envio) => (
                    <option key={envio.id} value={envio.id}>
                      {envio.codigo_guia} — {envio.destinatario_nombre}
                    </option>
                  ))}
                </select>
                {erroresReporte.envio_id && (
                  <p role="alert" className="mt-1 text-xs font-medium text-rose-700 dark:text-rose-400">
                    {erroresReporte.envio_id}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="inc-tipo-select"
                  className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-200"
                >
                  Tipo de incidencia *
                </label>
                <select
                  id="inc-tipo-select"
                  value={formReporte.tipo}
                  onChange={(e) => setFormReporte((prev) => ({ ...prev, tipo: e.target.value }))}
                  className="min-h-10 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                >
                  {Object.entries(TIPOS_INCIDENCIA).map(([valor, etiqueta]) => (
                    <option key={valor} value={valor}>
                      {etiqueta}
                    </option>
                  ))}
                </select>
                {erroresReporte.tipo && (
                  <p role="alert" className="mt-1 text-xs font-medium text-rose-700 dark:text-rose-400">
                    {erroresReporte.tipo}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="inc-descripcion"
                  className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-200"
                >
                  Descripción *
                </label>
                <textarea
                  id="inc-descripcion"
                  rows={3}
                  value={formReporte.descripcion}
                  onChange={(e) => setFormReporte((prev) => ({ ...prev, descripcion: e.target.value }))}
                  placeholder="Detalla el motivo de la incidencia..."
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                />
                {erroresReporte.descripcion && (
                  <p role="alert" className="mt-1 text-xs font-medium text-rose-700 dark:text-rose-400">
                    {erroresReporte.descripcion}
                  </p>
                )}
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalReporteAbierto(false)}
                  className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={guardandoReporte}
                  className="inline-flex items-center gap-2 rounded-xl bg-amber-600 px-4 py-2 text-sm font-semibold text-white hover:bg-amber-700 disabled:opacity-60"
                >
                  {guardandoReporte && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                  <span>Guardar reporte</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Resolver Incidencia (solo admin) */}
      {isAdmin && incidenciaResolviendo && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-resolver-inc-titulo"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-xs"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setIncidenciaResolviendo(null)
            }
          }}
        >
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 id="modal-resolver-inc-titulo" className="text-lg font-bold text-slate-900 dark:text-white">
                  Gestionar Incidencia
                </h2>
                <p className="font-mono text-xs text-slate-600 dark:text-slate-400">
                  {incidenciaResolviendo.envio?.codigo_guia || `#${incidenciaResolviendo.envio_id}`}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIncidenciaResolviendo(null)}
                aria-label="Cerrar modal"
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={manejarResolverIncidencia} noValidate className="mt-4 space-y-4">
              <div>
                <label
                  htmlFor="inc-resolucion-estado"
                  className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-200"
                >
                  Estado de resolución *
                </label>
                <select
                  id="inc-resolucion-estado"
                  value={formResolucion.estado_resolucion}
                  onChange={(e) =>
                    setFormResolucion((prev) => ({ ...prev, estado_resolucion: e.target.value }))
                  }
                  className="min-h-10 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                >
                  <option value="en_revision">En revisión</option>
                  <option value="resuelta">Resuelta</option>
                  <option value="abierta">Abierta</option>
                </select>
                {erroresResolucion.estado_resolucion && (
                  <p role="alert" className="mt-1 text-xs font-medium text-rose-700 dark:text-rose-400">
                    {erroresResolucion.estado_resolucion}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="inc-resolucion-detalle"
                  className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-200"
                >
                  Detalle de resolución {formResolucion.estado_resolucion === 'resuelta' ? '*' : '(opcional)'}
                </label>
                <textarea
                  id="inc-resolucion-detalle"
                  rows={3}
                  value={formResolucion.resolucion}
                  onChange={(e) =>
                    setFormResolucion((prev) => ({ ...prev, resolucion: e.target.value }))
                  }
                  placeholder="Describe las medidas tomadas para cerrar la incidencia..."
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                />
                {erroresResolucion.resolucion && (
                  <p role="alert" className="mt-1 text-xs font-medium text-rose-700 dark:text-rose-400">
                    {erroresResolucion.resolucion}
                  </p>
                )}
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIncidenciaResolviendo(null)}
                  className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={guardandoResolucion}
                  className="inline-flex items-center gap-2 rounded-xl bg-sky-600 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-700 disabled:opacity-60 dark:bg-sky-500 dark:text-slate-950"
                >
                  {guardandoResolucion && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                  <span>Guardar resolución</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
