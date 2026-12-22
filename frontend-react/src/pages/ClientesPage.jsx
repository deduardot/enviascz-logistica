import {
  Building2,
  Edit3,
  Loader2,
  Plus,
  Search,
  Store,
  Trash2,
  User,
  Users,
  X,
} from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import api from '../api/axios'
import Pagination from '../components/Pagination'
import ToastMessage from '../components/ToastMessage'
import { extraerErroresApi, validarCliente } from '../utils/validacionesEnvio'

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

const TIPOS_CLIENTE_META = {
  particular: {
    etiqueta: 'Particular',
    icono: User,
    clases: 'bg-sky-100 text-sky-900 border-sky-300 dark:bg-sky-950/70 dark:text-sky-200 dark:border-sky-800',
  },
  empresa: {
    etiqueta: 'Empresa',
    icono: Building2,
    clases: 'bg-indigo-100 text-indigo-900 border-indigo-300 dark:bg-indigo-950/70 dark:text-indigo-200 dark:border-indigo-800',
  },
  emprendimiento: {
    etiqueta: 'Emprendimiento',
    icono: Store,
    clases: 'bg-emerald-100 text-emerald-900 border-emerald-300 dark:bg-emerald-950/70 dark:text-emerald-200 dark:border-emerald-800',
  },
}

const FORM_INICIAL = {
  tipo_cliente: 'particular',
  nombre_razon_social: '',
  documento_ci_nit: '',
  telefono: '',
  departamento: 'Santa Cruz',
  direccion_referencia: '',
}

export default function ClientesPage() {
  const primerCampoRef = useRef(null)

  const [clientes, setClientes] = useState([])
  const [meta, setMeta] = useState(null)
  const [cargando, setCargando] = useState(true)
  const [pagina, setPagina] = useState(1)
  const [recargaId, setRecargaId] = useState(0)

  const [busquedaInput, setBusquedaInput] = useState('')
  const [busquedaDebounced, setBusquedaDebounced] = useState('')
  const [filtroTipo, setFiltroTipo] = useState('')

  const [toast, setToast] = useState({ mensaje: '', tipo: 'info' })

  // Modal crear/editar
  const [modalAbierto, setModalAbierto] = useState(false)
  const [clienteEditando, setClienteEditando] = useState(null)
  const [form, setForm] = useState(FORM_INICIAL)
  const [errores, setErrores] = useState({})
  const [guardando, setGuardando] = useState(false)

  // Modal eliminar
  const [clienteEliminar, setClienteEliminar] = useState(null)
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
    if (filtroTipo) {
      params.tipo_cliente = filtroTipo
    }

    api
      .get('/clientes', { params })
      .then((response) => {
        if (!activo) {
          return
        }
        setClientes(response.data?.data ?? [])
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
  }, [pagina, busquedaDebounced, filtroTipo, recargaId])

  useEffect(() => {
    const manejarEscape = (evento) => {
      if (evento.key !== 'Escape') {
        return
      }
      if (modalAbierto) {
        setModalAbierto(false)
      }
      if (clienteEliminar) {
        setClienteEliminar(null)
      }
    }

    window.addEventListener('keydown', manejarEscape)
    return () => window.removeEventListener('keydown', manejarEscape)
  }, [modalAbierto, clienteEliminar])

  const abrirModalCrear = () => {
    setClienteEditando(null)
    setForm(FORM_INICIAL)
    setErrores({})
    setModalAbierto(true)
    setTimeout(() => primerCampoRef.current?.focus(), 0)
  }

  const abrirModalEditar = (cliente) => {
    setClienteEditando(cliente)
    setForm({
      tipo_cliente: cliente.tipo_cliente || 'particular',
      nombre_razon_social: cliente.nombre_razon_social || '',
      documento_ci_nit: cliente.documento_ci_nit || '',
      telefono: cliente.telefono || '',
      departamento: cliente.departamento || 'Santa Cruz',
      direccion_referencia: cliente.direccion_referencia || '',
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

    const erroresLocales = validarCliente(form)
    if (Object.keys(erroresLocales).length > 0) {
      setErrores(erroresLocales)
      return
    }

    setGuardando(true)
    setErrores({})

    const payload = {
      tipo_cliente: form.tipo_cliente,
      nombre_razon_social: form.nombre_razon_social.trim(),
      documento_ci_nit: form.documento_ci_nit.trim(),
      telefono: form.telefono.trim(),
      departamento: form.departamento.trim(),
      direccion_referencia: form.direccion_referencia.trim(),
    }

    try {
      if (clienteEditando) {
        await api.put(`/clientes/${clienteEditando.id}`, payload)
        setToast({ mensaje: 'Cliente actualizado correctamente.', tipo: 'exito' })
      } else {
        await api.post('/clientes', payload)
        setToast({ mensaje: 'Cliente registrado correctamente.', tipo: 'exito' })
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
    if (!clienteEliminar) {
      return
    }

    setEliminando(true)
    try {
      await api.delete(`/clientes/${clienteEliminar.id}`)
      setToast({
        mensaje: `Cliente "${clienteEliminar.nombre_razon_social}" eliminado correctamente.`,
        tipo: 'exito',
      })
      setClienteEliminar(null)
      setCargando(true)
      setRecargaId((n) => n + 1)
    } catch (error) {
      const { mensajeGeneral, errores: erroresServidor } = extraerErroresApi(error)
      setToast({
        mensaje: erroresServidor.cliente || mensajeGeneral,
        tipo: 'error',
      })
      setClienteEliminar(null)
    } finally {
      setEliminando(false)
    }
  }

  const renderTipoBadge = (tipo) => {
    const metaTipo = TIPOS_CLIENTE_META[tipo] || TIPOS_CLIENTE_META.particular
    const Icono = metaTipo.icono
    return (
      <span
        className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${metaTipo.clases}`}
      >
        <Icono className="h-3.5 w-3.5" aria-hidden="true" />
        <span>{metaTipo.etiqueta}</span>
      </span>
    )
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            Clientes Remitentes
          </h1>
          <p className="mt-0.5 text-sm text-slate-600 dark:text-slate-400">
            Empresas, emprendimientos y personas naturales registradas para envíos.
          </p>
        </div>

        <button
          type="button"
          onClick={abrirModalCrear}
          className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-sky-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-sky-700 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Nuevo Cliente</span>
        </button>
      </div>

      {toast.mensaje && (
        <ToastMessage
          mensaje={toast.mensaje}
          tipo={toast.tipo}
          onClose={() => setToast({ mensaje: '', tipo: 'info' })}
        />
      )}

      {/* Buscador y filtro */}
      <section
        aria-label="Filtros de clientes"
        className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          <div className="relative md:col-span-8">
            <label htmlFor="clientes-search" className="sr-only">
              Buscar cliente por nombre, CI/NIT o teléfono
            </label>
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              id="clientes-search"
              type="search"
              value={busquedaInput}
              onChange={(e) => setBusquedaInput(e.target.value)}
              placeholder="Buscar por nombre o razón social, CI/NIT o celular..."
              className="min-h-10 w-full rounded-xl border border-slate-300 bg-white py-2 pr-3 pl-9 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
          </div>

          <div className="md:col-span-4">
            <label htmlFor="clientes-filtro-tipo" className="sr-only">
              Filtrar por tipo de cliente
            </label>
            <select
              id="clientes-filtro-tipo"
              value={filtroTipo}
              onChange={(e) => {
                setFiltroTipo(e.target.value)
                setPagina(1)
                setCargando(true)
              }}
              className="min-h-10 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            >
              <option value="">Todos los tipos</option>
              <option value="empresa">Empresa</option>
              <option value="emprendimiento">Emprendimiento</option>
              <option value="particular">Particular</option>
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
          <p className="text-sm text-slate-600 dark:text-slate-400">Cargando clientes...</p>
        </div>
      ) : clientes.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-4 py-12 text-center dark:border-slate-700 dark:bg-slate-900">
          <Users className="mx-auto h-10 w-10 text-slate-400" aria-hidden="true" />
          <h2 className="mt-3 text-base font-bold text-slate-900 dark:text-white">
            No se encontraron clientes
          </h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Prueba con otro término de búsqueda o registra un nuevo remitente.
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
                    <th className="px-4 py-3">Cliente</th>
                    <th className="px-4 py-3">Tipo</th>
                    <th className="px-4 py-3">CI / NIT</th>
                    <th className="px-4 py-3">Celular</th>
                    <th className="px-4 py-3">Ubicación</th>
                    <th className="px-4 py-3 text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {clientes.map((cliente) => (
                    <tr
                      key={cliente.id}
                      className="transition-colors hover:bg-slate-50/80 dark:hover:bg-slate-800/40"
                    >
                      <td className="px-4 py-3.5 align-top">
                        <p className="font-semibold text-slate-900 dark:text-white">
                          {cliente.nombre_razon_social}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {cliente.direccion_referencia}
                        </p>
                      </td>
                      <td className="px-4 py-3.5 align-top">
                        {renderTipoBadge(cliente.tipo_cliente)}
                      </td>
                      <td className="px-4 py-3.5 align-top font-mono text-xs font-semibold text-slate-800 dark:text-slate-200">
                        {cliente.documento_ci_nit}
                      </td>
                      <td className="px-4 py-3.5 align-top font-mono text-xs font-semibold text-slate-800 dark:text-slate-200">
                        {cliente.telefono}
                      </td>
                      <td className="px-4 py-3.5 align-top text-slate-700 dark:text-slate-300">
                        {cliente.departamento}
                      </td>
                      <td className="px-4 py-3.5 align-top">
                        <div className="flex justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => abrirModalEditar(cliente)}
                            aria-label={`Editar cliente ${cliente.nombre_razon_social}`}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                          >
                            <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Editar</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setClienteEliminar(cliente)}
                            aria-label={`Eliminar cliente ${cliente.nombre_razon_social}`}
                            className="inline-flex items-center justify-center rounded-lg border border-rose-300 bg-rose-50 p-1.5 text-rose-700 hover:bg-rose-100 dark:border-rose-900 dark:bg-rose-950/60 dark:text-rose-300"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Tarjetas móvil 375px */}
          <div className="space-y-3 md:hidden">
            {clientes.map((cliente) => (
              <article
                key={cliente.id}
                className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <h2 className="break-words text-sm font-bold text-slate-900 dark:text-white">
                    {cliente.nombre_razon_social}
                  </h2>
                  {renderTipoBadge(cliente.tipo_cliente)}
                </div>

                <div className="mt-2.5 space-y-1 text-xs text-slate-600 dark:text-slate-300">
                  <p>
                    <strong className="text-slate-900 dark:text-white">CI / NIT:</strong>{' '}
                    <span className="font-mono">{cliente.documento_ci_nit}</span>
                  </p>
                  <p>
                    <strong className="text-slate-900 dark:text-white">Celular:</strong>{' '}
                    <span className="font-mono">{cliente.telefono}</span>
                  </p>
                  <p className="break-words">
                    <strong className="text-slate-900 dark:text-white">{cliente.departamento}:</strong>{' '}
                    {cliente.direccion_referencia}
                  </p>
                </div>

                <div className="mt-3 grid grid-cols-2 gap-2 border-t border-slate-200 pt-3 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => abrirModalEditar(cliente)}
                    className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                  >
                    <Edit3 className="h-4 w-4" aria-hidden="true" />
                    <span>Editar</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setClienteEliminar(cliente)}
                    className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl border border-rose-300 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 dark:border-rose-900 dark:bg-rose-950/60 dark:text-rose-300"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                    <span>Eliminar</span>
                  </button>
                </div>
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

      {/* Modal Crear / Editar Cliente */}
      {modalAbierto && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-cliente-titulo"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-xs"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setModalAbierto(false)
            }
          }}
        >
          <div className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between gap-3">
              <h2 id="modal-cliente-titulo" className="text-lg font-bold text-slate-900 dark:text-white">
                {clienteEditando ? 'Editar Cliente' : 'Nuevo Cliente Remitente'}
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
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="cliente-tipo"
                    className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-200"
                  >
                    Tipo de cliente *
                  </label>
                  <select
                    ref={primerCampoRef}
                    id="cliente-tipo"
                    value={form.tipo_cliente}
                    onChange={(e) => actualizarCampo('tipo_cliente', e.target.value)}
                    className="min-h-10 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                  >
                    <option value="particular">Particular</option>
                    <option value="empresa">Empresa</option>
                    <option value="emprendimiento">Emprendimiento</option>
                  </select>
                  {errores.tipo_cliente && (
                    <p role="alert" className="mt-1 text-xs font-medium text-rose-700 dark:text-rose-400">
                      {errores.tipo_cliente}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="cliente-departamento"
                    className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-200"
                  >
                    Departamento *
                  </label>
                  <select
                    id="cliente-departamento"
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
              </div>

              <div>
                <label
                  htmlFor="cliente-nombre"
                  className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-200"
                >
                  Nombre o razón social *
                </label>
                <input
                  id="cliente-nombre"
                  type="text"
                  value={form.nombre_razon_social}
                  onChange={(e) => actualizarCampo('nombre_razon_social', e.target.value)}
                  placeholder="Ej. Importadora Oriente S.R.L."
                  aria-invalid={Boolean(errores.nombre_razon_social)}
                  className="min-h-10 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                />
                {errores.nombre_razon_social && (
                  <p role="alert" className="mt-1 text-xs font-medium text-rose-700 dark:text-rose-400">
                    {errores.nombre_razon_social}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="cliente-doc"
                    className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-200"
                  >
                    CI o NIT *
                  </label>
                  <input
                    id="cliente-doc"
                    type="text"
                    value={form.documento_ci_nit}
                    onChange={(e) => actualizarCampo('documento_ci_nit', e.target.value)}
                    placeholder="Ej. 3458912014"
                    aria-invalid={Boolean(errores.documento_ci_nit)}
                    className="min-h-10 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                  />
                  {errores.documento_ci_nit && (
                    <p role="alert" className="mt-1 text-xs font-medium text-rose-700 dark:text-rose-400">
                      {errores.documento_ci_nit}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="cliente-telefono"
                    className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-200"
                  >
                    Celular (8 dígitos, inicia en 6 o 7) *
                  </label>
                  <input
                    id="cliente-telefono"
                    type="tel"
                    inputMode="numeric"
                    maxLength={8}
                    value={form.telefono}
                    onChange={(e) => actualizarCampo('telefono', e.target.value)}
                    placeholder="Ej. 76543210"
                    aria-invalid={Boolean(errores.telefono)}
                    className="min-h-10 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                  />
                  {errores.telefono && (
                    <p role="alert" className="mt-1 text-xs font-medium text-rose-700 dark:text-rose-400">
                      {errores.telefono}
                    </p>
                  )}
                </div>
              </div>

              <div>
                <label
                  htmlFor="cliente-direccion"
                  className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-200"
                >
                  Dirección de referencia *
                </label>
                <input
                  id="cliente-direccion"
                  type="text"
                  value={form.direccion_referencia}
                  onChange={(e) => actualizarCampo('direccion_referencia', e.target.value)}
                  placeholder="Ej. Av. Grigotá 2do Anillo Nro. 1580"
                  aria-invalid={Boolean(errores.direccion_referencia)}
                  className="min-h-10 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                />
                {errores.direccion_referencia && (
                  <p role="alert" className="mt-1 text-xs font-medium text-rose-700 dark:text-rose-400">
                    {errores.direccion_referencia}
                  </p>
                )}
              </div>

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
                  <span>{clienteEditando ? 'Guardar cambios' : 'Registrar cliente'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Confirmar Eliminación */}
      {clienteEliminar && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-eliminar-cliente-titulo"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-xs"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setClienteEliminar(null)
            }
          }}
        >
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl dark:border-slate-800 dark:bg-slate-900">
            <h2 id="modal-eliminar-cliente-titulo" className="text-lg font-bold text-slate-900 dark:text-white">
              Eliminar cliente
            </h2>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
              ¿Deseas eliminar a{' '}
              <strong className="text-slate-900 dark:text-white">
                {clienteEliminar.nombre_razon_social}
              </strong>
              ? Si posee envíos registrados, el sistema impedirá su eliminación.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setClienteEliminar(null)}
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
