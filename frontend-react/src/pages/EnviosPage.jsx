import {
  AlertTriangle,
  ArrowRightCircle,
  CheckCircle2,
  Edit3,
  Loader2,
  Package,
  Plus,
  Printer,
  Search,
  Trash2,
  Truck,
  X,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import api from '../api/axios'
import EstadoBadge from '../components/EstadoBadge'
import GuiaImprimibleModal from '../components/GuiaImprimibleModal'
import Pagination from '../components/Pagination'
import ToastMessage from '../components/ToastMessage'
import { TARIFAS_OPCIONES } from '../utils/cotizadorLocal'
import { ESTADOS_ENVIO, obtenerMetaEstado } from '../utils/estadosEnvio'
import { formatearFechaBolivia, formatearMonedaBs } from '../utils/formatoGuia'
import { extraerErroresApi } from '../utils/validacionesEnvio'

const TIPOS_INCIDENCIA = [
  { valor: 'retraso', etiqueta: 'Retraso en ruta' },
  { valor: 'danio', etiqueta: 'Daño en paquete' },
  { valor: 'extravio', etiqueta: 'Extravío' },
  { valor: 'direccion_incorrecta', etiqueta: 'Dirección incorrecta' },
]

function obtenerEtiquetaTarifa(valor) {
  return TARIFAS_OPCIONES.find((item) => item.valor === valor)?.etiqueta || valor
}

export default function EnviosPage() {
  const location = useLocation()

  const [kpis, setKpis] = useState({
    envios_hoy: 0,
    envios_en_transito: 0,
    envios_entregados: 0,
    incidencias_abiertas: 0,
  })
  const [cargandoKpis, setCargandoKpis] = useState(true)

  const [envios, setEnvios] = useState([])
  const [meta, setMeta] = useState(null)
  const [cargandoLista, setCargandoLista] = useState(true)
  const [pagina, setPagina] = useState(1)
  const [recargaId, setRecargaId] = useState(0)
  const [recargaKpisId, setRecargaKpisId] = useState(0)

  const [busquedaInput, setBusquedaInput] = useState('')
  const [busquedaDebounced, setBusquedaDebounced] = useState('')
  const [filtroEstado, setFiltroEstado] = useState('')
  const [filtroTarifa, setFiltroTarifa] = useState('')

  const [toast, setToast] = useState(() =>
    location.state?.toast ? location.state.toast : { mensaje: '', tipo: 'info' },
  )

  // Modal Imprimir Guía
  const [envioParaImprimir, setEnvioParaImprimir] = useState(null)

  // Modal Avanzar Estado
  const [envioAvanzar, setEnvioAvanzar] = useState(null)
  const [formEstado, setFormEstado] = useState({ estado: '', ubicacion: '', comentario: '' })
  const [erroresEstado, setErroresEstado] = useState({})
  const [guardandoEstado, setGuardandoEstado] = useState(false)

  // Modal Reportar Incidencia
  const [envioIncidencia, setEnvioIncidencia] = useState(null)
  const [formIncidencia, setFormIncidencia] = useState({ tipo: 'retraso', descripcion: '' })
  const [erroresIncidencia, setErroresIncidencia] = useState({})
  const [guardandoIncidencia, setGuardandoIncidencia] = useState(false)

  // Modal Eliminar
  const [envioEliminar, setEnvioEliminar] = useState(null)
  const [eliminando, setEliminando] = useState(false)

  // Debounce 300 ms para buscador
  useEffect(() => {
    const timer = setTimeout(() => {
      setBusquedaDebounced(busquedaInput.trim())
      setPagina(1)
    }, 300)

    return () => clearTimeout(timer)
  }, [busquedaInput])

  useEffect(() => {
    let activo = true

    api
      .get('/dashboard/resumen')
      .then((response) => {
        if (!activo) {
          return
        }
        setKpis({
          envios_hoy: response.data?.envios_hoy ?? 0,
          envios_en_transito: response.data?.envios_en_transito ?? 0,
          envios_entregados: response.data?.envios_entregados ?? 0,
          incidencias_abiertas: response.data?.incidencias_abiertas ?? 0,
        })
      })
      .catch(() => {
        // Mantener valores actuales si falla KPI
      })
      .finally(() => {
        if (activo) {
          setCargandoKpis(false)
        }
      })

    return () => {
      activo = false
    }
  }, [recargaKpisId])

  useEffect(() => {
    let activo = true
    const params = { page: pagina }
    if (busquedaDebounced) {
      params.search = busquedaDebounced
    }
    if (filtroEstado) {
      params.estado = filtroEstado
    }
    if (filtroTarifa) {
      params.tipo_tarifa = filtroTarifa
    }

    api
      .get('/envios', { params })
      .then((response) => {
        if (!activo) {
          return
        }
        setEnvios(response.data?.data ?? [])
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
          setCargandoLista(false)
        }
      })

    return () => {
      activo = false
    }
  }, [pagina, busquedaDebounced, filtroEstado, filtroTarifa, recargaId])

  // Cerrar modales con Escape
  useEffect(() => {
    const manejarEscape = (evento) => {
      if (evento.key !== 'Escape') {
        return
      }
      if (envioAvanzar) {
        setEnvioAvanzar(null)
      }
      if (envioIncidencia) {
        setEnvioIncidencia(null)
      }
      if (envioEliminar) {
        setEnvioEliminar(null)
      }
    }

    window.addEventListener('keydown', manejarEscape)
    return () => window.removeEventListener('keydown', manejarEscape)
  }, [envioAvanzar, envioIncidencia, envioEliminar])

  const abrirModalAvanzar = (envio) => {
    const primeraTransicion = envio.transiciones_disponibles?.[0] || ''
    setEnvioAvanzar(envio)
    setFormEstado({
      estado: primeraTransicion,
      ubicacion: '',
      comentario: '',
    })
    setErroresEstado({})
  }

  const manejarGuardarEstado = async (evento) => {
    evento.preventDefault()
    if (!envioAvanzar) {
      return
    }

    const erroresLocales = {}
    if (!formEstado.estado) {
      erroresLocales.estado = 'Seleccione el siguiente estado del envío.'
    }
    if (!formEstado.ubicacion.trim()) {
      erroresLocales.ubicacion = 'La ubicación actual es obligatoria.'
    }
    if (!formEstado.comentario.trim()) {
      erroresLocales.comentario = 'El comentario de seguimiento es obligatorio.'
    }

    if (Object.keys(erroresLocales).length > 0) {
      setErroresEstado(erroresLocales)
      return
    }

    setGuardandoEstado(true)
    setErroresEstado({})

    try {
      await api.patch(`/envios/${envioAvanzar.id}/estado`, {
        estado: formEstado.estado,
        ubicacion: formEstado.ubicacion.trim(),
        comentario: formEstado.comentario.trim(),
      })

      setEnvioAvanzar(null)
      setToast({
        mensaje: `Estado de la guía ${envioAvanzar.codigo_guia} actualizado correctamente.`,
        tipo: 'exito',
      })
      setCargandoLista(true)
      setRecargaId((n) => n + 1)
      setRecargaKpisId((n) => n + 1)
    } catch (error) {
      const { errores, mensajeGeneral } = extraerErroresApi(error)
      setErroresEstado(errores)
      if (Object.keys(errores).length === 0) {
        setToast({ mensaje: mensajeGeneral, tipo: 'error' })
      }
    } finally {
      setGuardandoEstado(false)
    }
  }

  const abrirModalIncidencia = (envio) => {
    setEnvioIncidencia(envio)
    setFormIncidencia({ tipo: 'retraso', descripcion: '' })
    setErroresIncidencia({})
  }

  const manejarGuardarIncidencia = async (evento) => {
    evento.preventDefault()
    if (!envioIncidencia) {
      return
    }

    const erroresLocales = {}
    if (!formIncidencia.tipo) {
      erroresLocales.tipo = 'Seleccione el tipo de incidencia.'
    }
    if (formIncidencia.descripcion.trim().length < 5) {
      erroresLocales.descripcion = 'Describa la incidencia con al menos 5 caracteres.'
    }

    if (Object.keys(erroresLocales).length > 0) {
      setErroresIncidencia(erroresLocales)
      return
    }

    setGuardandoIncidencia(true)
    setErroresIncidencia({})

    try {
      await api.post('/incidencias', {
        envio_id: envioIncidencia.id,
        tipo: formIncidencia.tipo,
        descripcion: formIncidencia.descripcion.trim(),
      })

      setEnvioIncidencia(null)
      setToast({
        mensaje: `Incidencia reportada para la guía ${envioIncidencia.codigo_guia}.`,
        tipo: 'exito',
      })
      setRecargaKpisId((n) => n + 1)
    } catch (error) {
      const { errores, mensajeGeneral } = extraerErroresApi(error)
      setErroresIncidencia(errores)
      if (Object.keys(errores).length === 0) {
        setToast({ mensaje: mensajeGeneral, tipo: 'error' })
      }
    } finally {
      setGuardandoIncidencia(false)
    }
  }

  const confirmarEliminarEnvio = async () => {
    if (!envioEliminar) {
      return
    }

    setEliminando(true)
    try {
      await api.delete(`/envios/${envioEliminar.id}`)
      setToast({
        mensaje: `Envío ${envioEliminar.codigo_guia} eliminado correctamente.`,
        tipo: 'exito',
      })
      setEnvioEliminar(null)
      setCargandoLista(true)
      setRecargaId((n) => n + 1)
      setRecargaKpisId((n) => n + 1)
    } catch (error) {
      const { mensajeGeneral } = extraerErroresApi(error)
      setToast({ mensaje: mensajeGeneral, tipo: 'error' })
      setEnvioEliminar(null)
    } finally {
      setEliminando(false)
    }
  }

  const tarjetasKpi = [
    {
      etiqueta: 'Envíos de hoy',
      valor: kpis.envios_hoy,
      icono: Package,
      clasesIcono: 'bg-sky-100 text-sky-700 dark:bg-sky-950 dark:text-sky-300',
    },
    {
      etiqueta: 'En tránsito',
      valor: kpis.envios_en_transito,
      icono: Truck,
      clasesIcono: 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300',
    },
    {
      etiqueta: 'Entregados',
      valor: kpis.envios_entregados,
      icono: CheckCircle2,
      clasesIcono: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300',
    },
    {
      etiqueta: 'Incidencias abiertas',
      valor: kpis.incidencias_abiertas,
      icono: AlertTriangle,
      clasesIcono: 'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300',
    },
  ]

  return (
    <div className="space-y-5">
      {/* Encabezado */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div className="min-w-0">
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            Gestión de Envíos
          </h1>
          <p className="mt-0.5 text-sm text-slate-600 dark:text-slate-400">
            Control operativo de encomiendas, estados de custodia e impresión de guías.
          </p>
        </div>

        <Link
          to="/envios/nuevo"
          className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-sky-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-sky-700 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Nuevo Envío</span>
        </Link>
      </div>

      {toast.mensaje && (
        <ToastMessage
          mensaje={toast.mensaje}
          tipo={toast.tipo}
          onClose={() => setToast({ mensaje: '', tipo: 'info' })}
        />
      )}

      {/* 4 Tarjetas KPI */}
      <section aria-label="Indicadores operativos" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {tarjetasKpi.map((kpi) => {
          const Icono = kpi.icono
          return (
            <article
              key={kpi.etiqueta}
              className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="truncate text-xs font-semibold text-slate-600 dark:text-slate-400">
                  {kpi.etiqueta}
                </span>
                <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${kpi.clasesIcono}`}>
                  <Icono className="h-4 w-4" aria-hidden="true" />
                </div>
              </div>
              <p className="mt-2 text-2xl font-extrabold text-slate-900 dark:text-white">
                {cargandoKpis ? '—' : kpi.valor}
              </p>
            </article>
          )
        })}
      </section>

      {/* Barra de búsqueda y filtros */}
      <section
        aria-label="Filtros de envíos"
        className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          <div className="relative md:col-span-6">
            <label htmlFor="envios-search" className="sr-only">
              Buscar envío por guía, remitente, destinatario o teléfono
            </label>
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              id="envios-search"
              type="search"
              value={busquedaInput}
              onChange={(e) => setBusquedaInput(e.target.value)}
              placeholder="Buscar guía, destinatario, cliente o CI/NIT..."
              className="min-h-10 w-full rounded-xl border border-slate-300 bg-white py-2 pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-400 dark:border-slate-700 dark:bg-slate-950 dark:text-white dark:placeholder:text-slate-500"
            />
          </div>

          <div className="md:col-span-3">
            <label htmlFor="envios-filtro-estado" className="sr-only">
              Filtrar por estado
            </label>
            <select
              id="envios-filtro-estado"
              value={filtroEstado}
              onChange={(e) => {
                setFiltroEstado(e.target.value)
                setPagina(1)
                setCargandoLista(true)
              }}
              className="min-h-10 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            >
              <option value="">Todos los estados</option>
              {Object.values(ESTADOS_ENVIO).map((est) => (
                <option key={est.codigo} value={est.codigo}>
                  {est.etiqueta}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-3">
            <label htmlFor="envios-filtro-tarifa" className="sr-only">
              Filtrar por modalidad de tarifa
            </label>
            <select
              id="envios-filtro-tarifa"
              value={filtroTarifa}
              onChange={(e) => {
                setFiltroTarifa(e.target.value)
                setPagina(1)
                setCargandoLista(true)
              }}
              className="min-h-10 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            >
              <option value="">Todas las tarifas</option>
              {TARIFAS_OPCIONES.map((tarifa) => (
                <option key={tarifa.valor} value={tarifa.valor}>
                  {tarifa.etiqueta}
                </option>
              ))}
            </select>
          </div>
        </div>
      </section>

      {/* Listado */}
      {cargandoLista ? (
        <div
          role="status"
          aria-live="polite"
          className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-slate-200 bg-white py-14 dark:border-slate-800 dark:bg-slate-900"
        >
          <Loader2 className="h-7 w-7 animate-spin text-sky-600 dark:text-sky-400" aria-hidden="true" />
          <p className="text-sm text-slate-600 dark:text-slate-400">Cargando envíos...</p>
        </div>
      ) : envios.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-4 py-12 text-center dark:border-slate-700 dark:bg-slate-900">
          <Package className="mx-auto h-10 w-10 text-slate-400" aria-hidden="true" />
          <h2 className="mt-3 text-base font-bold text-slate-900 dark:text-white">
            No se encontraron envíos
          </h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Ajusta los filtros o registra una nueva encomienda.
          </p>
        </div>
      ) : (
        <>
          {/* Tabla escritorio (md:) */}
          <div className="hidden overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs md:block dark:border-slate-800 dark:bg-slate-900">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold tracking-wide text-slate-600 uppercase dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-400">
                  <tr>
                    <th className="px-4 py-3">Guía</th>
                    <th className="px-4 py-3">Remitente / Destinatario</th>
                    <th className="px-4 py-3">Destino</th>
                    <th className="px-4 py-3">Tarifa y Flete</th>
                    <th className="px-4 py-3">Estado</th>
                    <th className="px-4 py-3 text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {envios.map((envio) => {
                    const tieneTransiciones = (envio.transiciones_disponibles?.length ?? 0) > 0
                    return (
                      <tr
                        key={envio.id}
                        className="transition-colors hover:bg-slate-50/80 dark:hover:bg-slate-800/40"
                      >
                        <td className="px-4 py-3.5 align-top">
                          <span className="font-mono text-sm font-bold text-slate-900 dark:text-white">
                            {envio.codigo_guia}
                          </span>
                          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                            {formatearFechaBolivia(envio.created_at)}
                          </p>
                        </td>

                        <td className="px-4 py-3.5 align-top">
                          <p className="font-semibold text-slate-900 dark:text-white">
                            {envio.cliente?.nombre_razon_social || '—'}
                          </p>
                          <p className="text-xs text-slate-600 dark:text-slate-400">
                            Para: <span className="font-medium">{envio.destinatario_nombre}</span> ({envio.destinatario_telefono})
                          </p>
                        </td>

                        <td className="px-4 py-3.5 align-top">
                          <p className="font-medium text-slate-900 dark:text-white">
                            {envio.destino?.departamento || '—'}
                          </p>
                          <p className="text-xs text-slate-600 dark:text-slate-400">
                            {envio.destino?.localidad || '—'}
                          </p>
                        </td>

                        <td className="px-4 py-3.5 align-top">
                          <p className="font-bold text-slate-900 dark:text-white">
                            {formatearMonedaBs(envio.costo_flete)}
                          </p>
                          <p className="text-xs text-slate-600 dark:text-slate-400">
                            {obtenerEtiquetaTarifa(envio.tipo_tarifa)} · {Number(envio.peso_kg).toFixed(2)} kg
                          </p>
                        </td>

                        <td className="px-4 py-3.5 align-top">
                          <EstadoBadge estado={envio.estado} />
                        </td>

                        <td className="px-4 py-3.5 align-top">
                          <div className="flex flex-wrap items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => setEnvioParaImprimir(envio)}
                              title="Imprimir Guía / WhatsApp"
                              aria-label={`Imprimir guía ${envio.codigo_guia}`}
                              className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                            >
                              <Printer className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Guía</span>
                            </button>

                            {tieneTransiciones && (
                              <button
                                type="button"
                                onClick={() => abrirModalAvanzar(envio)}
                                title="Avanzar estado"
                                aria-label={`Avanzar estado de ${envio.codigo_guia}`}
                                className="inline-flex items-center gap-1 rounded-lg bg-sky-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-sky-700 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400"
                              >
                                <ArrowRightCircle className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>Avanzar</span>
                              </button>
                            )}

                            <button
                              type="button"
                              onClick={() => abrirModalIncidencia(envio)}
                              title="Reportar incidencia"
                              aria-label={`Reportar incidencia en ${envio.codigo_guia}`}
                              className="inline-flex items-center justify-center rounded-lg border border-amber-300 bg-amber-50 p-1.5 text-amber-800 hover:bg-amber-100 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-300 dark:hover:bg-amber-900/60"
                            >
                              <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>

                            {envio.permite_edicion ? (
                              <>
                                <Link
                                  to={`/envios/${envio.id}/editar`}
                                  title="Editar envío"
                                  aria-label={`Editar envío ${envio.codigo_guia}`}
                                  className="inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white p-1.5 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                                >
                                  <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                                </Link>
                                <button
                                  type="button"
                                  onClick={() => setEnvioEliminar(envio)}
                                  title="Eliminar envío"
                                  aria-label={`Eliminar envío ${envio.codigo_guia}`}
                                  className="inline-flex items-center justify-center rounded-lg border border-rose-300 bg-rose-50 p-1.5 text-rose-700 hover:bg-rose-100 dark:border-rose-900 dark:bg-rose-950/60 dark:text-rose-300 dark:hover:bg-rose-900/60"
                                >
                                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                                </button>
                              </>
                            ) : (
                              <>
                                <button
                                  type="button"
                                  disabled
                                  title="Solo se puede editar en estado Registrado"
                                  aria-label="Edición deshabilitada"
                                  className="inline-flex cursor-not-allowed items-center justify-center rounded-lg border border-slate-200 bg-slate-100 p-1.5 text-slate-400 opacity-50 dark:border-slate-800 dark:bg-slate-800/50 dark:text-slate-600"
                                >
                                  <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                                </button>
                                <button
                                  type="button"
                                  disabled
                                  title="Solo se puede eliminar en estado Registrado"
                                  aria-label="Eliminación deshabilitada"
                                  className="inline-flex cursor-not-allowed items-center justify-center rounded-lg border border-slate-200 bg-slate-100 p-1.5 text-slate-400 opacity-50 dark:border-slate-800 dark:bg-slate-800/50 dark:text-slate-600"
                                >
                                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                                </button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Tarjetas móvil (< md, 375px sin scroll horizontal) */}
          <div className="space-y-3 md:hidden">
            {envios.map((envio) => {
              const tieneTransiciones = (envio.transiciones_disponibles?.length ?? 0) > 0
              return (
                <article
                  key={envio.id}
                  className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-sm font-extrabold text-slate-900 dark:text-white">
                      {envio.codigo_guia}
                    </span>
                    <EstadoBadge estado={envio.estado} />
                  </div>

                  <div className="mt-3 space-y-1 text-xs text-slate-600 dark:text-slate-300">
                    <p className="break-words">
                      <strong className="text-slate-900 dark:text-white">De:</strong>{' '}
                      {envio.cliente?.nombre_razon_social || '—'}
                    </p>
                    <p className="break-words">
                      <strong className="text-slate-900 dark:text-white">Para:</strong>{' '}
                      {envio.destinatario_nombre} ({envio.destinatario_telefono})
                    </p>
                    <p>
                      <strong className="text-slate-900 dark:text-white">Destino:</strong>{' '}
                      {envio.destino ? `${envio.destino.departamento} — ${envio.destino.localidad}` : '—'}
                    </p>
                    <div className="flex items-center justify-between pt-1">
                      <span>
                        {obtenerEtiquetaTarifa(envio.tipo_tarifa)} · {Number(envio.peso_kg).toFixed(2)} kg
                      </span>
                      <span className="text-sm font-extrabold text-sky-700 dark:text-sky-400">
                        {formatearMonedaBs(envio.costo_flete)}
                      </span>
                    </div>
                  </div>

                  <div className="mt-3 grid grid-cols-2 gap-2 border-t border-slate-200 pt-3 dark:border-slate-800">
                    <button
                      type="button"
                      onClick={() => setEnvioParaImprimir(envio)}
                      className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                    >
                      <Printer className="h-4 w-4" aria-hidden="true" />
                      <span>Imprimir Guía</span>
                    </button>

                    {tieneTransiciones ? (
                      <button
                        type="button"
                        onClick={() => abrirModalAvanzar(envio)}
                        className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl bg-sky-600 px-3 py-2 text-xs font-semibold text-white hover:bg-sky-700 dark:bg-sky-500 dark:text-slate-950"
                      >
                        <ArrowRightCircle className="h-4 w-4" aria-hidden="true" />
                        <span>Avanzar Estado</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => abrirModalIncidencia(envio)}
                        className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-900 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-200"
                      >
                        <AlertTriangle className="h-4 w-4" aria-hidden="true" />
                        <span>Incidencia</span>
                      </button>
                    )}

                    {tieneTransiciones && (
                      <button
                        type="button"
                        onClick={() => abrirModalIncidencia(envio)}
                        className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-900 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-200"
                      >
                        <AlertTriangle className="h-4 w-4" aria-hidden="true" />
                        <span>Incidencia</span>
                      </button>
                    )}

                    {envio.permite_edicion && (
                      <div className="col-span-2 grid grid-cols-2 gap-2">
                        <Link
                          to={`/envios/${envio.id}/editar`}
                          className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                        >
                          <Edit3 className="h-4 w-4" aria-hidden="true" />
                          <span>Editar</span>
                        </Link>
                        <button
                          type="button"
                          onClick={() => setEnvioEliminar(envio)}
                          className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl border border-rose-300 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 dark:border-rose-900 dark:bg-rose-950/60 dark:text-rose-300"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                          <span>Eliminar</span>
                        </button>
                      </div>
                    )}
                  </div>
                </article>
              )
            })}
          </div>

          <Pagination
            meta={meta}
            onPageChange={(nuevaPagina) => {
              setPagina(nuevaPagina)
              setCargandoLista(true)
            }}
          />
        </>
      )}

      {/* Modal Imprimir Guía */}
      <GuiaImprimibleModal
        envio={envioParaImprimir}
        abierto={Boolean(envioParaImprimir)}
        onClose={() => setEnvioParaImprimir(null)}
      />

      {/* Modal Rápido Avanzar Estado */}
      {envioAvanzar && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-avanzar-titulo"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-xs"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setEnvioAvanzar(null)
            }
          }}
        >
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 id="modal-avanzar-titulo" className="text-lg font-bold text-slate-900 dark:text-white">
                  Avanzar Estado
                </h2>
                <p className="font-mono text-xs text-slate-600 dark:text-slate-400">
                  {envioAvanzar.codigo_guia} · Actual: {obtenerMetaEstado(envioAvanzar.estado).etiqueta}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEnvioAvanzar(null)}
                aria-label="Cerrar modal"
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={manejarGuardarEstado} noValidate className="mt-4 space-y-4">
              <div>
                <label
                  htmlFor="avanzar-estado-select"
                  className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-200"
                >
                  Nuevo estado disponible
                </label>
                <select
                  id="avanzar-estado-select"
                  value={formEstado.estado}
                  onChange={(e) => setFormEstado((prev) => ({ ...prev, estado: e.target.value }))}
                  aria-invalid={Boolean(erroresEstado.estado)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                >
                  {(envioAvanzar.transiciones_disponibles || []).map((codigo) => (
                    <option key={codigo} value={codigo}>
                      {obtenerMetaEstado(codigo).etiqueta}
                    </option>
                  ))}
                </select>
                {erroresEstado.estado && (
                  <p role="alert" className="mt-1 text-xs font-medium text-rose-700 dark:text-rose-400">
                    {erroresEstado.estado}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="avanzar-ubicacion"
                  className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-200"
                >
                  Ubicación actual
                </label>
                <input
                  id="avanzar-ubicacion"
                  type="text"
                  value={formEstado.ubicacion}
                  onChange={(e) => setFormEstado((prev) => ({ ...prev, ubicacion: e.target.value }))}
                  placeholder="Ej. Almacén de Despacho Santa Cruz"
                  aria-invalid={Boolean(erroresEstado.ubicacion)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                />
                {erroresEstado.ubicacion && (
                  <p role="alert" className="mt-1 text-xs font-medium text-rose-700 dark:text-rose-400">
                    {erroresEstado.ubicacion}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="avanzar-comentario"
                  className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-200"
                >
                  Comentario de custodia
                </label>
                <textarea
                  id="avanzar-comentario"
                  rows={3}
                  value={formEstado.comentario}
                  onChange={(e) => setFormEstado((prev) => ({ ...prev, comentario: e.target.value }))}
                  placeholder="Ej. Encomienda verificada y embarcada en unidad #12."
                  aria-invalid={Boolean(erroresEstado.comentario)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                />
                {erroresEstado.comentario && (
                  <p role="alert" className="mt-1 text-xs font-medium text-rose-700 dark:text-rose-400">
                    {erroresEstado.comentario}
                  </p>
                )}
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEnvioAvanzar(null)}
                  className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={guardandoEstado}
                  className="inline-flex items-center gap-2 rounded-xl bg-sky-600 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-700 disabled:opacity-60 dark:bg-sky-500 dark:text-slate-950"
                >
                  {guardandoEstado && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                  <span>Guardar cambio</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Reportar Incidencia */}
      {envioIncidencia && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-incidencia-titulo"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-xs"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setEnvioIncidencia(null)
            }
          }}
        >
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 id="modal-incidencia-titulo" className="text-lg font-bold text-slate-900 dark:text-white">
                  Reportar Incidencia
                </h2>
                <p className="font-mono text-xs text-slate-600 dark:text-slate-400">
                  Guía {envioIncidencia.codigo_guia}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEnvioIncidencia(null)}
                aria-label="Cerrar modal"
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={manejarGuardarIncidencia} noValidate className="mt-4 space-y-4">
              <div>
                <label
                  htmlFor="rapida-incidencia-tipo"
                  className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-200"
                >
                  Tipo de incidencia
                </label>
                <select
                  id="rapida-incidencia-tipo"
                  value={formIncidencia.tipo}
                  onChange={(e) => setFormIncidencia((prev) => ({ ...prev, tipo: e.target.value }))}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                >
                  {TIPOS_INCIDENCIA.map((tipo) => (
                    <option key={tipo.valor} value={tipo.valor}>
                      {tipo.etiqueta}
                    </option>
                  ))}
                </select>
                {erroresIncidencia.tipo && (
                  <p role="alert" className="mt-1 text-xs font-medium text-rose-700 dark:text-rose-400">
                    {erroresIncidencia.tipo}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="rapida-incidencia-desc"
                  className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-200"
                >
                  Descripción detallada
                </label>
                <textarea
                  id="rapida-incidencia-desc"
                  rows={3}
                  value={formIncidencia.descripcion}
                  onChange={(e) =>
                    setFormIncidencia((prev) => ({ ...prev, descripcion: e.target.value }))
                  }
                  placeholder="Describe lo sucedido con el envío..."
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                />
                {erroresIncidencia.descripcion && (
                  <p role="alert" className="mt-1 text-xs font-medium text-rose-700 dark:text-rose-400">
                    {erroresIncidencia.descripcion}
                  </p>
                )}
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEnvioIncidencia(null)}
                  className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={guardandoIncidencia}
                  className="inline-flex items-center gap-2 rounded-xl bg-amber-600 px-4 py-2 text-sm font-semibold text-white hover:bg-amber-700 disabled:opacity-60"
                >
                  {guardandoIncidencia && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                  <span>Registrar incidencia</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Confirmar Eliminación */}
      {envioEliminar && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-eliminar-envio-titulo"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-xs"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setEnvioEliminar(null)
            }
          }}
        >
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl dark:border-slate-800 dark:bg-slate-900">
            <h2 id="modal-eliminar-envio-titulo" className="text-lg font-bold text-slate-900 dark:text-white">
              Eliminar envío
            </h2>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
              ¿Confirmas eliminar la guía{' '}
              <span className="font-mono font-bold text-slate-900 dark:text-white">
                {envioEliminar.codigo_guia}
              </span>
              ? Esta acción no se puede deshacer.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEnvioEliminar(null)}
                className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={confirmarEliminarEnvio}
                disabled={eliminando}
                className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700 disabled:opacity-60"
              >
                {eliminando && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                <span>Eliminar definitivamente</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
