import {
  AlertCircle,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  Clock,
  FileDown,
  Loader2,
  Lock,
  MapPin,
  Package,
  Search,
  ShieldAlert,
  X,
} from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import api from '../api/axios'
import EstadoBadge from '../components/EstadoBadge'
import GuiaImprimibleModal from '../components/GuiaImprimibleModal'
import ThemeToggle from '../components/ThemeToggle'
import { TARIFAS_OPCIONES } from '../utils/cotizadorLocal'
import { ORDEN_FLUJO_ESTADOS, obtenerMetaEstado } from '../utils/estadosEnvio'
import { formatearFechaBolivia } from '../utils/formatoGuia'

const DESCRIPCION_CUIDADO_TARIFA = {
  estandar: 'Envío estándar con manipulación segura en ruta interdepartamental.',
  express: 'Despacho prioritario con atención preferente de embarque y arribo.',
  fragil: 'Carga frágil con manejo especial y estiba protegida durante todo el trayecto.',
  contraentrega: 'Modalidad contraentrega: verificación de pago y documento al retirar.',
}

function obtenerEtiquetaTarifa(tipoTarifa) {
  return TARIFAS_OPCIONES.find((item) => item.valor === tipoTarifa)?.etiqueta || tipoTarifa || 'Estándar'
}

export default function RastreoPublicoPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const { codigoGuia: paramCodigo } = useParams()
  const inputGuiaRef = useRef(null)

  const codigoEnUrl = (searchParams.get('guia') || paramCodigo || '').trim().toUpperCase()

  const [codigoInput, setCodigoInput] = useState(codigoEnUrl)
  const [modalGuiaAbierto, setModalGuiaAbierto] = useState(false)
  const [loading, setLoading] = useState(() => Boolean(codigoEnUrl))
  const [intentoConsulta, setIntentoConsulta] = useState(0)
  const [estadoConsulta, setEstadoConsulta] = useState({
    codigoResuelto: '',
    envio: null,
    error: '',
    esLimiteTasa: false,
    esErrorConexion: false,
  })

  useEffect(() => {
    if (!codigoEnUrl) {
      inputGuiaRef.current?.focus()
    }
  }, [codigoEnUrl])

  useEffect(() => {
    if (!codigoEnUrl) {
      return undefined
    }

    let activo = true

    const consultarEnvio = async () => {
      try {
        const response = await api.get(`/rastreo/${encodeURIComponent(codigoEnUrl)}`)
        if (!activo) {
          return
        }
        setEstadoConsulta({
          codigoResuelto: codigoEnUrl,
          envio: response.data?.data ?? null,
          error: '',
          esLimiteTasa: false,
          esErrorConexion: false,
        })
      } catch (error) {
        if (!activo) {
          return
        }
        const sinRespuestaServidor = !error.response || error.code === 'ECONNABORTED'
        const status = error.response?.status
        let mensaje = 'No pudimos consultar el envío en este momento. Intenta nuevamente.'

        if (sinRespuestaServidor) {
          mensaje =
            'No se pudo conectar con el servidor de rastreo. Intente nuevamente en unos momentos.'
        } else if (status === 404) {
          mensaje = `No encontramos ninguna encomienda con el código «${codigoEnUrl}». Verifica el formato (ejemplo: ENV-2026-0001).`
        } else if (status === 429) {
          mensaje =
            error.response?.data?.message ||
            'Realizaste demasiadas consultas en poco tiempo. Espera un minuto e intenta nuevamente.'
        }

        setEstadoConsulta({
          codigoResuelto: codigoEnUrl,
          envio: null,
          error: mensaje,
          esLimiteTasa: status === 429,
          esErrorConexion: sinRespuestaServidor,
        })
      } finally {
        if (activo) {
          setLoading(false)
        }
      }
    }

    consultarEnvio()

    return () => {
      activo = false
    }
  }, [codigoEnUrl, intentoConsulta])

  const cargando =
    Boolean(codigoEnUrl) && (loading || estadoConsulta.codigoResuelto !== codigoEnUrl)
  const envio =
    codigoEnUrl && estadoConsulta.codigoResuelto === codigoEnUrl ? estadoConsulta.envio : null
  const errorConsulta =
    codigoEnUrl && estadoConsulta.codigoResuelto === codigoEnUrl ? estadoConsulta.error : ''
  const esLimiteTasa =
    codigoEnUrl && estadoConsulta.codigoResuelto === codigoEnUrl ? estadoConsulta.esLimiteTasa : false
  const esErrorConexion =
    codigoEnUrl && estadoConsulta.codigoResuelto === codigoEnUrl
      ? estadoConsulta.esErrorConexion
      : false

  const manejarBuscar = (evento) => {
    evento.preventDefault()
    const codigoLimpio = codigoInput.trim().toUpperCase()

    if (!codigoLimpio) {
      inputGuiaRef.current?.focus()
      return
    }

    setCodigoInput(codigoLimpio)
    setLoading(true)
    setEstadoConsulta({
      codigoResuelto: '',
      envio: null,
      error: '',
      esLimiteTasa: false,
      esErrorConexion: false,
    })

    if (codigoLimpio === codigoEnUrl) {
      setIntentoConsulta((prev) => prev + 1)
    } else {
      setSearchParams({ guia: codigoLimpio })
    }
  }

  const manejarLimpiar = () => {
    setCodigoInput('')
    setModalGuiaAbierto(false)
    setLoading(false)
    setEstadoConsulta({
      codigoResuelto: '',
      envio: null,
      error: '',
      esLimiteTasa: false,
      esErrorConexion: false,
    })
    setSearchParams({})
    inputGuiaRef.current?.focus()
  }

  const metaEstadoActual = envio ? obtenerMetaEstado(envio.estado) : null
  const indiceProgreso = envio ? ORDEN_FLUJO_ESTADOS.indexOf(envio.estado) : -1
  const historialOrdenado = envio?.historial_seguimientos
    ? [...envio.historial_seguimientos].reverse()
    : []

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      {/* Encabezado público */}
      <header className="no-print sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur dark:border-slate-800 dark:bg-slate-900/95">
        <div className="mx-auto flex h-16 max-w-4xl items-center justify-between gap-2 px-3 sm:px-6">
          <Link to="/rastrear" onClick={manejarLimpiar} className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-sky-600 text-white shadow-sm">
              <Package className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <span className="block truncate text-base font-extrabold tracking-tight text-slate-900 dark:text-white">
                EnviaSCZ
              </span>
              <span className="block truncate text-[11px] font-medium text-slate-600 dark:text-slate-400">
                Rastreo de encomiendas
              </span>
            </div>
          </Link>

          <div className="flex shrink-0 items-center gap-2">
            <ThemeToggle />
            <Link
              to="/login"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-100 sm:px-3 sm:text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              <Lock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Acceso personal</span>
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-4xl px-3 py-6 sm:px-6 sm:py-10">
        {/* Buscador principal */}
        <section
          aria-labelledby="titulo-rastreo"
          className="no-print rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-8 dark:border-slate-800 dark:bg-slate-900"
        >
          <div className="max-w-2xl">
            <h1
              id="titulo-rastreo"
              className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl dark:text-white"
            >
              Rastrea tu encomienda en Bolivia
            </h1>
            <p className="mt-2 text-sm text-slate-600 sm:text-base dark:text-slate-300">
              Ingresa tu código de guía para ver la ubicación actual, el historial completo de custodia y descargar tu comprobante.
            </p>
          </div>

          <form onSubmit={manejarBuscar} className="mt-5 flex flex-col gap-3 sm:flex-row" noValidate>
            <div className="relative flex-1">
              <label htmlFor="buscador-guia" className="sr-only">
                Código de guía de encomienda
              </label>
              <Search
                className="pointer-events-none absolute top-1/2 left-3.5 h-5 w-5 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                ref={inputGuiaRef}
                id="buscador-guia"
                name="guia"
                type="text"
                inputMode="text"
                autoComplete="off"
                spellCheck={false}
                value={codigoInput}
                onChange={(e) => setCodigoInput(e.target.value.toUpperCase())}
                placeholder="Ej. ENV-2026-0001"
                aria-describedby="ayuda-formato-guia"
                className="min-h-12 w-full rounded-xl border border-slate-300 bg-white py-3 pr-10 pl-11 font-mono text-base font-semibold tracking-wide text-slate-900 uppercase placeholder:font-sans placeholder:font-normal placeholder:tracking-normal placeholder:text-slate-400 dark:border-slate-700 dark:bg-slate-950 dark:text-white dark:placeholder:text-slate-500"
              />
              {codigoInput && (
                <button
                  type="button"
                  onClick={manejarLimpiar}
                  aria-label="Limpiar código de guía"
                  className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-700 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              )}
            </div>

            <button
              type="submit"
              disabled={cargando || !codigoInput.trim()}
              className="inline-flex min-h-12 shrink-0 items-center justify-center gap-2 rounded-xl bg-sky-600 px-6 py-3 text-base font-semibold text-white shadow-sm transition-colors hover:bg-sky-700 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400"
            >
              {cargando ? (
                <>
                  <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
                  <span>Buscando...</span>
                </>
              ) : (
                <>
                  <Search className="h-5 w-5" aria-hidden="true" />
                  <span>Rastrear</span>
                </>
              )}
            </button>
          </form>

          <p id="ayuda-formato-guia" className="mt-2.5 text-xs text-slate-500 dark:text-slate-400">
            Formato de guía: <span className="font-mono font-semibold text-slate-700 dark:text-slate-300">ENV-2026-0001</span> (puedes escribirlo o escanear el código QR de tu boleta).
          </p>
        </section>

        {/* Estado de carga */}
        {cargando && (
          <div
            role="status"
            aria-live="polite"
            className="mt-6 flex flex-col items-center justify-center gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-12 text-center dark:border-slate-800 dark:bg-slate-900"
          >
            <Loader2 className="h-8 w-8 animate-spin text-sky-600 dark:text-sky-400" aria-hidden="true" />
            <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
              Consultando estado de la guía <span className="font-mono font-bold">{codigoEnUrl}</span>...
            </p>
          </div>
        )}

        {/* Estado de error (404 / 429 / red) */}
        {!cargando && errorConsulta && (
          <section
            role="alert"
            aria-live="assertive"
            className={`mt-6 rounded-2xl border p-5 sm:p-6 ${
              esLimiteTasa
                ? 'border-amber-300 bg-amber-50 text-amber-950 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-100'
                : 'border-rose-300 bg-rose-50 text-rose-950 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-100'
            }`}
          >
            <div className="flex items-start gap-3">
              {esLimiteTasa ? (
                <ShieldAlert className="mt-0.5 h-6 w-6 shrink-0" aria-hidden="true" />
              ) : (
                <AlertCircle className="mt-0.5 h-6 w-6 shrink-0" aria-hidden="true" />
              )}
              <div className="min-w-0 flex-1">
                <h2 className="text-base font-bold">
                  {esLimiteTasa
                    ? 'Límite de consultas alcanzado'
                    : esErrorConexion
                      ? 'Error de conexión con el servidor'
                      : 'No encontramos esa guía'}
                </h2>
                <p className="mt-1 text-sm leading-relaxed">{errorConsulta}</p>
              </div>
            </div>
          </section>
        )}

        {/* Resultado del rastreo */}
        {!cargando && envio && metaEstadoActual && (
          <div className="mt-6 space-y-6">
            {/* Tarjeta resumen */}
            <section
              aria-labelledby="resumen-guia-titulo"
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6 dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-5 sm:flex-row sm:items-start dark:border-slate-800">
                <div className="min-w-0 space-y-2">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="text-xs font-semibold tracking-wider text-slate-500 uppercase dark:text-slate-400">
                      Guía
                    </span>
                    <h2
                      id="resumen-guia-titulo"
                      className="rounded-lg bg-slate-100 px-2.5 py-0.5 font-mono text-lg font-extrabold tracking-wide text-slate-900 dark:bg-slate-800 dark:text-white"
                    >
                      {envio.codigo_guia}
                    </h2>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <EstadoBadge estado={envio.estado} size="md" />
                    <span className="text-xs text-slate-600 dark:text-slate-400">
                      Actualizado: {formatearFechaBolivia(envio.ultima_actualizacion)}
                    </span>
                  </div>

                  <p className="text-sm text-slate-700 dark:text-slate-300">
                    {metaEstadoActual.siguientePaso}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setModalGuiaAbierto(true)}
                  className="no-print inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-sky-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-sky-700 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400"
                >
                  <FileDown className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Descargar / Imprimir Guía PDF</span>
                </button>
              </div>

              {/* Barra de progreso del flujo estándar */}
              {envio.estado !== 'devuelto' && (
                <div className="mt-5" aria-label="Progreso del envío">
                  <ol className="grid grid-cols-5 gap-1.5 sm:gap-3">
                    {ORDEN_FLUJO_ESTADOS.map((codigoPaso, idx) => {
                      const pasoMeta = obtenerMetaEstado(codigoPaso)
                      const completado = idx <= indiceProgreso
                      const actual = idx === indiceProgreso
                      return (
                        <li key={codigoPaso} className="min-w-0">
                          <div
                            className={`h-2 rounded-full transition-colors ${
                              completado
                                ? 'bg-sky-600 dark:bg-sky-400'
                                : 'bg-slate-200 dark:bg-slate-800'
                            }`}
                          />
                          <p
                            className={`mt-1.5 truncate text-[11px] sm:text-xs ${
                              actual
                                ? 'font-bold text-sky-700 dark:text-sky-300'
                                : completado
                                  ? 'font-medium text-slate-700 dark:text-slate-300'
                                  : 'text-slate-500 dark:text-slate-500'
                            }`}
                          >
                            {pasoMeta.etiqueta}
                          </p>
                        </li>
                      )
                    })}
                  </ol>
                </div>
              )}

              {/* Datos clave del envío */}
              <dl className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-950/60">
                  <dt className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 uppercase dark:text-slate-400">
                    <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Ruta</span>
                  </dt>
                  <dd className="mt-1.5 flex flex-wrap items-center gap-1.5 text-sm font-bold text-slate-900 dark:text-white">
                    <span>{envio.origen_departamento || 'Santa Cruz'}</span>
                    <ArrowRight className="h-3.5 w-3.5 text-sky-600 dark:text-sky-400" aria-hidden="true" />
                    <span>
                      {envio.destino
                        ? `${envio.destino.departamento} — ${envio.destino.localidad}`
                        : '—'}
                    </span>
                  </dd>
                </div>

                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-950/60">
                  <dt className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 uppercase dark:text-slate-400">
                    <CalendarClock className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Entrega estimada</span>
                  </dt>
                  <dd className="mt-1.5 text-sm font-bold text-slate-900 dark:text-white">
                    {envio.destino?.dias_estimados
                      ? `${envio.destino.dias_estimados} ${
                          envio.destino.dias_estimados === 1 ? 'día hábil' : 'días hábiles'
                        }`
                      : 'Consultar en agencia'}
                  </dd>
                  <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
                    Registrado: {formatearFechaBolivia(envio.fecha_registro)}
                  </p>
                </div>

                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 sm:col-span-2 lg:col-span-1 dark:border-slate-800 dark:bg-slate-950/60">
                  <dt className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 uppercase dark:text-slate-400">
                    <Package className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Paquete y modalidad</span>
                  </dt>
                  <dd className="mt-1.5 text-sm font-bold text-slate-900 dark:text-white">
                    {obtenerEtiquetaTarifa(envio.tipo_tarifa)} · {Number(envio.peso_kg || 0).toFixed(2)} kg
                  </dd>
                  <p className="mt-0.5 break-words text-xs text-slate-600 dark:text-slate-400">
                    {envio.descripcion_paquete}
                  </p>
                </div>
              </dl>

              {/* Cuidados y partes involucradas (sin datos sensibles) */}
              <div className="mt-4 grid grid-cols-1 gap-3 border-t border-slate-200 pt-4 text-sm sm:grid-cols-2 dark:border-slate-800">
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-slate-500 uppercase dark:text-slate-400">
                    Remitente / Destinatario
                  </p>
                  <p className="mt-1 break-words text-slate-800 dark:text-slate-200">
                    <span className="font-medium">De:</span> {envio.remitente_nombre || '—'}
                  </p>
                  <p className="break-words text-slate-800 dark:text-slate-200">
                    <span className="font-medium">Para:</span> {envio.destinatario_nombre || '—'}
                  </p>
                </div>

                <div className="min-w-0 rounded-xl border border-sky-200 bg-sky-50/70 p-3 dark:border-sky-900 dark:bg-sky-950/40">
                  <p className="text-xs font-semibold text-sky-900 uppercase dark:text-sky-300">
                    Cuidados del envío
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-sky-950 dark:text-sky-100">
                    {DESCRIPCION_CUIDADO_TARIFA[envio.tipo_tarifa] ||
                      DESCRIPCION_CUIDADO_TARIFA.estandar}
                  </p>
                </div>
              </div>
            </section>

            {/* Línea de tiempo vertical de historial_seguimientos */}
            <section
              aria-labelledby="historial-titulo"
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6 dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="flex items-center justify-between gap-2">
                <h2
                  id="historial-titulo"
                  className="text-lg font-bold text-slate-900 dark:text-white"
                >
                  Historial de seguimiento
                </h2>
                <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                  {historialOrdenado.length}{' '}
                  {historialOrdenado.length === 1 ? 'evento' : 'eventos'}
                </span>
              </div>

              {historialOrdenado.length === 0 ? (
                <p className="mt-4 text-sm text-slate-600 dark:text-slate-400">
                  Aún no existen movimientos registrados para esta guía.
                </p>
              ) : (
                <ol className="relative mt-5 space-y-5 border-l-2 border-slate-200 pl-5 dark:border-slate-800">
                  {historialOrdenado.map((evento, index) => {
                    const esReciente = index === 0
                    const metaEvento = obtenerMetaEstado(evento.estado_nuevo)
                    return (
                      <li
                        key={`${evento.estado_nuevo}-${evento.created_at}-${index}`}
                        className="relative min-w-0"
                      >
                        <span
                          aria-hidden="true"
                          className={`absolute top-1.5 -left-[27px] flex h-3.5 w-3.5 items-center justify-center rounded-full ring-4 ring-white dark:ring-slate-900 ${
                            esReciente ? metaEvento.clasesPunto : 'bg-slate-400 dark:bg-slate-600'
                          }`}
                        />

                        <div
                          className={`rounded-xl border p-3.5 sm:p-4 ${
                            esReciente
                              ? 'border-sky-200 bg-sky-50/50 dark:border-sky-900 dark:bg-sky-950/30'
                              : 'border-slate-200 bg-slate-50/60 dark:border-slate-800 dark:bg-slate-950/40'
                          }`}
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-2">
                              <EstadoBadge estado={evento.estado_nuevo} />
                              {esReciente && (
                                <span className="inline-flex items-center gap-1 rounded-full bg-sky-600 px-2 py-0.5 text-[11px] font-semibold text-white dark:bg-sky-400 dark:text-slate-950">
                                  <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                                  Más reciente
                                </span>
                              )}
                            </div>

                            <time
                              dateTime={evento.created_at}
                              className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 dark:text-slate-400"
                            >
                              <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                              <span>{formatearFechaBolivia(evento.created_at)}</span>
                            </time>
                          </div>

                          <p className="mt-2 flex items-start gap-1.5 text-sm font-semibold text-slate-900 dark:text-white">
                            <MapPin
                              className="mt-0.5 h-4 w-4 shrink-0 text-sky-600 dark:text-sky-400"
                              aria-hidden="true"
                            />
                            <span className="break-words">{evento.ubicacion}</span>
                          </p>

                          <p className="mt-1 break-words text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                            {evento.comentario}
                          </p>
                        </div>
                      </li>
                    )
                  })}
                </ol>
              )}
            </section>
          </div>
        )}
      </main>

      {/* Modal imprimible / PDF */}
      <GuiaImprimibleModal
        envio={envio}
        abierto={modalGuiaAbierto}
        onClose={() => setModalGuiaAbierto(false)}
      />
    </div>
  )
}
