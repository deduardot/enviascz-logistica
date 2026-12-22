import { ArrowLeft, Calculator, Loader2, PackageCheck, Save } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import api from '../api/axios'
import GuiaImprimibleModal from '../components/GuiaImprimibleModal'
import ToastMessage from '../components/ToastMessage'
import {
  MEDIOS_PAGO_OPCIONES,
  TARIFAS_OPCIONES,
  calcularFleteLocal,
  calcularRecargoPeso,
} from '../utils/cotizadorLocal'
import { formatearMonedaBs } from '../utils/formatoGuia'
import { extraerErroresApi, validarEnvio } from '../utils/validacionesEnvio'

async function cargarCatalogoPaginado(endpoint, extraParams = {}) {
  const primera = await api.get(endpoint, { params: { ...extraParams, page: 1 } })
  const acumulados = [...(primera.data?.data ?? [])]
  const ultimaPagina = Math.min(primera.data?.meta?.last_page ?? 1, 5)

  if (ultimaPagina > 1) {
    const promesas = []
    for (let p = 2; p <= ultimaPagina; p += 1) {
      promesas.push(api.get(endpoint, { params: { ...extraParams, page: p } }))
    }
    const respuestas = await Promise.all(promesas)
    for (const resp of respuestas) {
      acumulados.push(...(resp.data?.data ?? []))
    }
  }

  return acumulados
}

const ESTADO_INICIAL = {
  cliente_id: '',
  destino_id: '',
  destinatario_nombre: '',
  destinatario_telefono: '',
  destinatario_documento: '',
  descripcion_paquete: '',
  peso_kg: '1.00',
  tipo_tarifa: 'estandar',
  medio_pago: 'efectivo',
  referencia_pago: '',
  observaciones: '',
}

export default function EnvioFormPage() {
  const { id } = useParams()
  const esEdicion = Boolean(id)
  const navigate = useNavigate()
  const primerCampoRef = useRef(null)
  const radiosTarifaRef = useRef([])

  const [clientes, setClientes] = useState([])
  const [destinos, setDestinos] = useState([])
  const [form, setForm] = useState(ESTADO_INICIAL)
  const [errores, setErrores] = useState({})
  const [toast, setToast] = useState({ mensaje: '', tipo: 'info' })
  const [cargando, setCargando] = useState(true)
  const [guardando, setGuardando] = useState(false)
  const [bloqueadoEdicion, setBloqueadoEdicion] = useState(false)
  const [codigoExistente, setCodigoExistente] = useState('')
  const [envioCreado, setEnvioCreado] = useState(null)

  useEffect(() => {
    let activo = true

    const cargarDatos = async () => {
      try {
        const promesas = [
          cargarCatalogoPaginado('/clientes'),
          cargarCatalogoPaginado('/destinos', { solo_activos: 1 }),
        ]

        if (esEdicion) {
          promesas.push(api.get(`/envios/${id}`))
        }

        const [listaClientes, listaDestinos, respEnvio] = await Promise.all(promesas)

        if (!activo) {
          return
        }

        setClientes(listaClientes)
        setDestinos(listaDestinos.filter((d) => d.activo))

        if (esEdicion && respEnvio?.data?.data) {
          const envio = respEnvio.data.data
          setCodigoExistente(envio.codigo_guia || '')
          setBloqueadoEdicion(!envio.permite_edicion)
          setForm({
            cliente_id: String(envio.cliente_id ?? ''),
            destino_id: String(envio.destino_id ?? ''),
            destinatario_nombre: envio.destinatario_nombre ?? '',
            destinatario_telefono: envio.destinatario_telefono ?? '',
            destinatario_documento: envio.destinatario_documento ?? '',
            descripcion_paquete: envio.descripcion_paquete ?? '',
            peso_kg: String(envio.peso_kg ?? '1.00'),
            tipo_tarifa: envio.tipo_tarifa ?? 'estandar',
            medio_pago: envio.medio_pago ?? 'efectivo',
            referencia_pago: envio.referencia_pago ?? '',
            observaciones: envio.observaciones ?? '',
          })
        }
      } catch (error) {
        if (!activo) {
          return
        }
        const { mensajeGeneral } = extraerErroresApi(error)
        setToast({ mensaje: mensajeGeneral, tipo: 'error' })
      } finally {
        if (activo) {
          setCargando(false)
          setTimeout(() => primerCampoRef.current?.focus(), 0)
        }
      }
    }

    cargarDatos()
    return () => {
      activo = false
    }
  }, [esEdicion, id])

  const clienteSeleccionado = useMemo(
    () => clientes.find((c) => String(c.id) === String(form.cliente_id)) || null,
    [clientes, form.cliente_id],
  )

  const destinoSeleccionado = useMemo(
    () => destinos.find((d) => String(d.id) === String(form.destino_id)) || null,
    [destinos, form.destino_id],
  )

  const recargoPeso = useMemo(() => calcularRecargoPeso(form.peso_kg), [form.peso_kg])
  const costoFleteEstimado = useMemo(() => {
    if (!destinoSeleccionado) {
      return null
    }
    return calcularFleteLocal(destinoSeleccionado.tarifa_base, form.peso_kg, form.tipo_tarifa)
  }, [destinoSeleccionado, form.peso_kg, form.tipo_tarifa])

  const actualizarCampo = (campo, valor) => {
    setForm((prev) => ({ ...prev, [campo]: valor }))
    if (errores[campo]) {
      setErrores((prev) => ({ ...prev, [campo]: '' }))
    }
  }

  const manejarTecladoTarifa = (evento, indiceActual) => {
    const total = TARIFAS_OPCIONES.length
    let siguienteIndice = null

    if (evento.key === 'ArrowRight' || evento.key === 'ArrowDown') {
      evento.preventDefault()
      siguienteIndice = (indiceActual + 1) % total
    } else if (evento.key === 'ArrowLeft' || evento.key === 'ArrowUp') {
      evento.preventDefault()
      siguienteIndice = (indiceActual - 1 + total) % total
    }

    if (siguienteIndice !== null) {
      const opcion = TARIFAS_OPCIONES[siguienteIndice]
      actualizarCampo('tipo_tarifa', opcion.valor)
      radiosTarifaRef.current[siguienteIndice]?.focus()
    }
  }

  const manejarGuardar = async (evento) => {
    evento.preventDefault()
    setToast({ mensaje: '', tipo: 'info' })

    const erroresLocales = validarEnvio(form)
    if (Object.keys(erroresLocales).length > 0) {
      setErrores(erroresLocales)
      setToast({ mensaje: 'Revisa los campos resaltados antes de guardar.', tipo: 'error' })
      return
    }

    setErrores({})
    setGuardando(true)

    const payload = {
      cliente_id: Number(form.cliente_id),
      destino_id: Number(form.destino_id),
      destinatario_nombre: form.destinatario_nombre.trim(),
      destinatario_telefono: form.destinatario_telefono.trim(),
      destinatario_documento: form.destinatario_documento.trim() || null,
      descripcion_paquete: form.descripcion_paquete.trim(),
      peso_kg: Number(form.peso_kg),
      tipo_tarifa: form.tipo_tarifa,
      medio_pago: form.medio_pago,
      referencia_pago: form.referencia_pago.trim() || null,
      observaciones: form.observaciones.trim() || null,
    }

    try {
      if (esEdicion) {
        await api.put(`/envios/${id}`, payload)
        navigate('/envios', {
          replace: true,
          state: {
            toast: {
              mensaje: `Envío ${codigoExistente} actualizado correctamente.`,
              tipo: 'exito',
            },
          },
        })
      } else {
        const response = await api.post('/envios', payload)
        const creado = response.data?.data
        setEnvioCreado(creado)
        setToast({
          mensaje: `Envío ${creado?.codigo_guia ?? ''} registrado con éxito.`,
          tipo: 'exito',
        })
      }
    } catch (error) {
      const { errores: erroresServidor, mensajeGeneral } = extraerErroresApi(error)
      setErrores(erroresServidor)
      setToast({ mensaje: mensajeGeneral, tipo: 'error' })
    } finally {
      setGuardando(false)
    }
  }

  if (cargando) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-slate-200 bg-white py-16 dark:border-slate-800 dark:bg-slate-900"
      >
        <Loader2 className="h-7 w-7 animate-spin text-sky-600 dark:text-sky-400" aria-hidden="true" />
        <p className="text-sm text-slate-600 dark:text-slate-400">Cargando formulario de envío...</p>
      </div>
    )
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link
            to="/envios"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-sky-700 hover:underline dark:text-sky-400"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Volver a envíos</span>
          </Link>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            {esEdicion ? `Editar Envío ${codigoExistente}` : 'Registrar Nuevo Envío'}
          </h1>
        </div>
      </div>

      {bloqueadoEdicion && (
        <ToastMessage
          tipo="advertencia"
          mensaje="Este envío ya avanzó de estado y no permite edición. Solo se pueden modificar encomiendas en estado Registrado."
        />
      )}

      {toast.mensaje && (
        <ToastMessage
          mensaje={toast.mensaje}
          tipo={toast.tipo}
          onClose={() => setToast({ mensaje: '', tipo: 'info' })}
        />
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Columna izquierda: Formulario en 2 bloques */}
        <form onSubmit={manejarGuardar} noValidate className="space-y-5 lg:col-span-7 xl:col-span-8">
          {/* Bloque 1 */}
          <fieldset
            disabled={bloqueadoEdicion || guardando}
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900"
          >
            <legend className="px-1 text-base font-bold text-slate-900 dark:text-white">
              1. Remitente y Destinatario
            </legend>

            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label
                  htmlFor="envio-cliente"
                  className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-200"
                >
                  Cliente remitente *
                </label>
                <select
                  ref={primerCampoRef}
                  id="envio-cliente"
                  name="cliente_id"
                  value={form.cliente_id}
                  onChange={(e) => actualizarCampo('cliente_id', e.target.value)}
                  aria-invalid={Boolean(errores.cliente_id)}
                  aria-describedby={errores.cliente_id ? 'error-cliente_id' : undefined}
                  className={`min-h-11 w-full rounded-xl border bg-white px-3 py-2 text-sm text-slate-900 dark:bg-slate-950 dark:text-white ${
                    errores.cliente_id
                      ? 'border-rose-500 dark:border-rose-400'
                      : 'border-slate-300 dark:border-slate-700'
                  }`}
                >
                  <option value="">Seleccione un cliente remitente...</option>
                  {clientes.map((cliente) => (
                    <option key={cliente.id} value={cliente.id}>
                      {cliente.nombre_razon_social} — {cliente.documento_ci_nit} ({cliente.telefono})
                    </option>
                  ))}
                </select>
                {errores.cliente_id && (
                  <p id="error-cliente_id" role="alert" className="mt-1 text-xs font-medium text-rose-700 dark:text-rose-400">
                    {errores.cliente_id}
                  </p>
                )}
              </div>

              <div className="sm:col-span-2">
                <label
                  htmlFor="envio-destino"
                  className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-200"
                >
                  Destino interdepartamental / provincial *
                </label>
                <select
                  id="envio-destino"
                  name="destino_id"
                  value={form.destino_id}
                  onChange={(e) => actualizarCampo('destino_id', e.target.value)}
                  aria-invalid={Boolean(errores.destino_id)}
                  aria-describedby={errores.destino_id ? 'error-destino_id' : undefined}
                  className={`min-h-11 w-full rounded-xl border bg-white px-3 py-2 text-sm text-slate-900 dark:bg-slate-950 dark:text-white ${
                    errores.destino_id
                      ? 'border-rose-500 dark:border-rose-400'
                      : 'border-slate-300 dark:border-slate-700'
                  }`}
                >
                  <option value="">Seleccione un destino activo...</option>
                  {destinos.map((destino) => (
                    <option key={destino.id} value={destino.id}>
                      {destino.departamento} — {destino.localidad} (Base: {formatearMonedaBs(destino.tarifa_base)} · {destino.dias_estimados} día(s))
                    </option>
                  ))}
                </select>
                {errores.destino_id && (
                  <p id="error-destino_id" role="alert" className="mt-1 text-xs font-medium text-rose-700 dark:text-rose-400">
                    {errores.destino_id}
                  </p>
                )}
              </div>

              <div className="sm:col-span-2">
                <label
                  htmlFor="envio-destinatario-nombre"
                  className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-200"
                >
                  Nombre completo del destinatario *
                </label>
                <input
                  id="envio-destinatario-nombre"
                  name="destinatario_nombre"
                  type="text"
                  value={form.destinatario_nombre}
                  onChange={(e) => actualizarCampo('destinatario_nombre', e.target.value)}
                  placeholder="Ej. Carlos Alberto Vaca Diez"
                  aria-invalid={Boolean(errores.destinatario_nombre)}
                  aria-describedby={errores.destinatario_nombre ? 'error-destinatario_nombre' : undefined}
                  className={`min-h-11 w-full rounded-xl border bg-white px-3.5 py-2 text-sm text-slate-900 dark:bg-slate-950 dark:text-white ${
                    errores.destinatario_nombre
                      ? 'border-rose-500 dark:border-rose-400'
                      : 'border-slate-300 dark:border-slate-700'
                  }`}
                />
                {errores.destinatario_nombre && (
                  <p id="error-destinatario_nombre" role="alert" className="mt-1 text-xs font-medium text-rose-700 dark:text-rose-400">
                    {errores.destinatario_nombre}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="envio-destinatario-telefono"
                  className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-200"
                >
                  Celular destinatario (Bolivia) *
                </label>
                <input
                  id="envio-destinatario-telefono"
                  name="destinatario_telefono"
                  type="tel"
                  inputMode="numeric"
                  maxLength={8}
                  value={form.destinatario_telefono}
                  onChange={(e) => actualizarCampo('destinatario_telefono', e.target.value)}
                  placeholder="Ej. 71234567"
                  aria-invalid={Boolean(errores.destinatario_telefono)}
                  aria-describedby={errores.destinatario_telefono ? 'error-destinatario_telefono' : undefined}
                  className={`min-h-11 w-full rounded-xl border bg-white px-3.5 py-2 text-sm text-slate-900 dark:bg-slate-950 dark:text-white ${
                    errores.destinatario_telefono
                      ? 'border-rose-500 dark:border-rose-400'
                      : 'border-slate-300 dark:border-slate-700'
                  }`}
                />
                {errores.destinatario_telefono && (
                  <p id="error-destinatario_telefono" role="alert" className="mt-1 text-xs font-medium text-rose-700 dark:text-rose-400">
                    {errores.destinatario_telefono}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="envio-destinatario-doc"
                  className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-200"
                >
                  CI / Documento destinatario (opcional)
                </label>
                <input
                  id="envio-destinatario-doc"
                  name="destinatario_documento"
                  type="text"
                  value={form.destinatario_documento}
                  onChange={(e) => actualizarCampo('destinatario_documento', e.target.value)}
                  placeholder="Ej. 6245189 SC"
                  className="min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                />
              </div>
            </div>
          </fieldset>

          {/* Bloque 2 */}
          <fieldset
            disabled={bloqueadoEdicion || guardando}
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900"
          >
            <legend className="px-1 text-base font-bold text-slate-900 dark:text-white">
              2. Detalle del Paquete, Tarifa y Pago
            </legend>

            <div className="mt-4 space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="sm:col-span-2">
                  <label
                    htmlFor="envio-descripcion"
                    className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-200"
                  >
                    Descripción del paquete *
                  </label>
                  <input
                    id="envio-descripcion"
                    name="descripcion_paquete"
                    type="text"
                    value={form.descripcion_paquete}
                    onChange={(e) => actualizarCampo('descripcion_paquete', e.target.value)}
                    placeholder="Ej. Caja con repuestos electrónicos"
                    aria-invalid={Boolean(errores.descripcion_paquete)}
                    aria-describedby={errores.descripcion_paquete ? 'error-descripcion_paquete' : undefined}
                    className={`min-h-11 w-full rounded-xl border bg-white px-3.5 py-2 text-sm text-slate-900 dark:bg-slate-950 dark:text-white ${
                      errores.descripcion_paquete
                        ? 'border-rose-500 dark:border-rose-400'
                        : 'border-slate-300 dark:border-slate-700'
                    }`}
                  />
                  {errores.descripcion_paquete && (
                    <p id="error-descripcion_paquete" role="alert" className="mt-1 text-xs font-medium text-rose-700 dark:text-rose-400">
                      {errores.descripcion_paquete}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="envio-peso"
                    className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-200"
                  >
                    Peso (kg) *
                  </label>
                  <input
                    id="envio-peso"
                    name="peso_kg"
                    type="number"
                    step="0.1"
                    min="0.1"
                    max="500"
                    value={form.peso_kg}
                    onChange={(e) => actualizarCampo('peso_kg', e.target.value)}
                    aria-invalid={Boolean(errores.peso_kg)}
                    aria-describedby={errores.peso_kg ? 'error-peso_kg' : undefined}
                    className={`min-h-11 w-full rounded-xl border bg-white px-3.5 py-2 text-sm text-slate-900 dark:bg-slate-950 dark:text-white ${
                      errores.peso_kg
                        ? 'border-rose-500 dark:border-rose-400'
                        : 'border-slate-300 dark:border-slate-700'
                    }`}
                  />
                  {errores.peso_kg && (
                    <p id="error-peso_kg" role="alert" className="mt-1 text-xs font-medium text-rose-700 dark:text-rose-400">
                      {errores.peso_kg}
                    </p>
                  )}
                </div>
              </div>

              {/* Modalidad de tarifa navegable con flechas */}
              <div>
                <span
                  id="label-modalidad-tarifa"
                  className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-200"
                >
                  Modalidad de tarifa * (usa las flechas o Tab para seleccionar)
                </span>
                <div
                  role="radiogroup"
                  aria-labelledby="label-modalidad-tarifa"
                  className="grid grid-cols-1 gap-2.5 sm:grid-cols-2"
                >
                  {TARIFAS_OPCIONES.map((opcion, idx) => {
                    const seleccionada = form.tipo_tarifa === opcion.valor
                    return (
                      <button
                        key={opcion.valor}
                        ref={(el) => {
                          radiosTarifaRef.current[idx] = el
                        }}
                        type="button"
                        role="radio"
                        aria-checked={seleccionada}
                        tabIndex={seleccionada ? 0 : -1}
                        onClick={() => actualizarCampo('tipo_tarifa', opcion.valor)}
                        onKeyDown={(e) => manejarTecladoTarifa(e, idx)}
                        className={`rounded-xl border p-3 text-left transition-colors ${
                          seleccionada
                            ? 'border-sky-600 bg-sky-50 ring-2 ring-sky-600/20 dark:border-sky-400 dark:bg-sky-950/60 dark:ring-sky-400/20'
                            : 'border-slate-300 bg-white hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-950 dark:hover:bg-slate-800/60'
                        }`}
                      >
                        <p className="text-sm font-bold text-slate-900 dark:text-white">
                          {opcion.etiqueta}
                        </p>
                        <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
                          {opcion.descripcion}
                        </p>
                      </button>
                    )
                  })}
                </div>
                {errores.tipo_tarifa && (
                  <p role="alert" className="mt-1 text-xs font-medium text-rose-700 dark:text-rose-400">
                    {errores.tipo_tarifa}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="envio-medio-pago"
                    className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-200"
                  >
                    Medio de pago *
                  </label>
                  <select
                    id="envio-medio-pago"
                    name="medio_pago"
                    value={form.medio_pago}
                    onChange={(e) => actualizarCampo('medio_pago', e.target.value)}
                    aria-invalid={Boolean(errores.medio_pago)}
                    className="min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                  >
                    {MEDIOS_PAGO_OPCIONES.map((medio) => (
                      <option key={medio.valor} value={medio.valor}>
                        {medio.etiqueta}
                      </option>
                    ))}
                  </select>
                  {errores.medio_pago && (
                    <p role="alert" className="mt-1 text-xs font-medium text-rose-700 dark:text-rose-400">
                      {errores.medio_pago}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="envio-referencia-pago"
                    className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-200"
                  >
                    Referencia de pago (opcional)
                  </label>
                  <input
                    id="envio-referencia-pago"
                    name="referencia_pago"
                    type="text"
                    value={form.referencia_pago}
                    onChange={(e) => actualizarCampo('referencia_pago', e.target.value)}
                    placeholder="Se genera automáticamente si se omite"
                    className="min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="envio-observaciones"
                  className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-200"
                >
                  Observaciones (opcional)
                </label>
                <textarea
                  id="envio-observaciones"
                  name="observaciones"
                  rows={2}
                  value={form.observaciones}
                  onChange={(e) => actualizarCampo('observaciones', e.target.value)}
                  placeholder="Instrucciones especiales de entrega o manejo..."
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                />
              </div>
            </div>
          </fieldset>

          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Link
              to="/envios"
              className="inline-flex min-h-11 items-center justify-center rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              Cancelar
            </Link>
            <button
              type="submit"
              disabled={guardando || bloqueadoEdicion}
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-sky-600 px-6 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-sky-700 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400"
            >
              {guardando ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  <span>Guardando...</span>
                </>
              ) : (
                <>
                  <Save className="h-4 w-4" aria-hidden="true" />
                  <span>{esEdicion ? 'Guardar cambios' : 'Registrar envío y generar guía'}</span>
                </>
              )}
            </button>
          </div>
        </form>

        {/* Columna derecha: Vista previa en vivo del flete y resumen */}
        <aside className="lg:col-span-5 xl:col-span-4">
          <div className="sticky top-6 space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center gap-2.5 border-b border-slate-200 pb-3 dark:border-slate-800">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-100 text-sky-700 dark:bg-sky-950 dark:text-sky-300">
                <Calculator className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  Cotización en vivo
                </h2>
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  Cálculo previo automático en Bolivianos
                </p>
              </div>
            </div>

            <div className="rounded-xl border border-sky-200 bg-sky-50 p-4 text-center dark:border-sky-900 dark:bg-sky-950/50">
              <p className="text-xs font-semibold tracking-wider text-sky-900 uppercase dark:text-sky-300">
                Flete Total Estimado
              </p>
              <p className="mt-1 text-3xl font-extrabold text-sky-950 dark:text-white">
                {costoFleteEstimado !== null ? formatearMonedaBs(costoFleteEstimado) : 'Bs. —'}
              </p>
              <p className="mt-1 text-xs text-sky-800 dark:text-sky-300">
                {destinoSeleccionado
                  ? `Entrega estimada: ${destinoSeleccionado.dias_estimados} día(s) hábiles`
                  : 'Seleccione un destino y peso para calcular'}
              </p>
            </div>

            <dl className="space-y-2 text-sm">
              <div className="flex justify-between gap-2">
                <dt className="text-slate-600 dark:text-slate-400">Tarifa base destino:</dt>
                <dd className="font-semibold text-slate-900 dark:text-white">
                  {destinoSeleccionado ? formatearMonedaBs(destinoSeleccionado.tarifa_base) : '—'}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-slate-600 dark:text-slate-400">Recargo peso (&gt; 1 kg):</dt>
                <dd className="font-semibold text-slate-900 dark:text-white">
                  {formatearMonedaBs(recargoPeso)}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-slate-600 dark:text-slate-400">Modalidad:</dt>
                <dd className="font-semibold text-slate-900 dark:text-white">
                  {TARIFAS_OPCIONES.find((t) => t.valor === form.tipo_tarifa)?.etiqueta || '—'}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-slate-600 dark:text-slate-400">Medio de pago:</dt>
                <dd className="font-semibold text-slate-900 dark:text-white">
                  {MEDIOS_PAGO_OPCIONES.find((m) => m.valor === form.medio_pago)?.etiqueta || '—'}
                </dd>
              </div>
            </dl>

            <div className="space-y-2 border-t border-slate-200 pt-3 text-xs text-slate-600 dark:border-slate-800 dark:text-slate-300">
              <p className="flex items-center gap-1.5 font-semibold text-slate-900 dark:text-white">
                <PackageCheck className="h-4 w-4 text-sky-600 dark:text-sky-400" aria-hidden="true" />
                <span>Resumen de Guía</span>
              </p>
              <p className="break-words">
                <strong>Remitente:</strong> {clienteSeleccionado?.nombre_razon_social || 'Pendiente'}
              </p>
              <p className="break-words">
                <strong>Destinatario:</strong> {form.destinatario_nombre || 'Pendiente'}
                {form.destinatario_telefono ? ` (${form.destinatario_telefono})` : ''}
              </p>
              <p>
                <strong>Destino:</strong>{' '}
                {destinoSeleccionado
                  ? `${destinoSeleccionado.departamento} — ${destinoSeleccionado.localidad}`
                  : 'Pendiente'}
              </p>
              <p className="break-words">
                <strong>Contenido:</strong> {form.descripcion_paquete || 'Pendiente'}
              </p>
            </div>
          </div>
        </aside>
      </div>

      {/* Modal automático al crear un envío nuevo */}
      <GuiaImprimibleModal
        envio={envioCreado}
        abierto={Boolean(envioCreado)}
        onClose={() => {
          const guia = envioCreado?.codigo_guia || ''
          setEnvioCreado(null)
          navigate('/envios', {
            replace: true,
            state: {
              toast: {
                mensaje: `Guía ${guia} registrada y lista para seguimiento.`,
                tipo: 'exito',
              },
            },
          })
        }}
      />
    </div>
  )
}
