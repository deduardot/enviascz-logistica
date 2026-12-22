import { MessageCircle, Package, Printer, X } from 'lucide-react'
import { QRCodeSVG } from 'qrcode.react'
import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { MEDIOS_PAGO_OPCIONES, TARIFAS_OPCIONES } from '../utils/cotizadorLocal'
import { obtenerMetaEstado } from '../utils/estadosEnvio'
import {
  construirEnlaceWhatsapp,
  construirUrlRastreo,
  formatearFechaBolivia,
  formatearMonedaBs,
} from '../utils/formatoGuia'
import EstadoBadge from './EstadoBadge'

function obtenerEtiquetaTarifa(valor) {
  return TARIFAS_OPCIONES.find((item) => item.valor === valor)?.etiqueta || valor || '—'
}

function obtenerEtiquetaPago(valor) {
  return MEDIOS_PAGO_OPCIONES.find((item) => item.valor === valor)?.etiqueta || valor || '—'
}

export default function GuiaImprimibleModal({ envio, abierto = true, onClose }) {
  const botonCerrarRef = useRef(null)

  useEffect(() => {
    if (!abierto || !envio) {
      return undefined
    }

    const overflowAnterior = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    botonCerrarRef.current?.focus()

    const manejarTeclado = (evento) => {
      if (evento.key === 'Escape') {
        onClose?.()
      }
    }

    window.addEventListener('keydown', manejarTeclado)
    return () => {
      document.body.style.overflow = overflowAnterior
      window.removeEventListener('keydown', manejarTeclado)
    }
  }, [abierto, envio, onClose])

  if (!abierto || !envio) {
    return null
  }

  const codigoGuia = String(envio.codigo_guia || '').toUpperCase()
  const urlRastreoQr = construirUrlRastreo(codigoGuia)
  const metaEstado = obtenerMetaEstado(envio.estado)

  const remitenteNombre = envio.cliente?.nombre_razon_social || envio.remitente_nombre || 'No registrado'
  const remitenteDocumento = envio.cliente?.documento_ci_nit || null
  const remitenteTelefono = envio.cliente?.telefono || null
  const remitenteOrigen = envio.cliente?.departamento || envio.origen_departamento || 'Santa Cruz'
  const remitenteDireccion = envio.cliente?.direccion_referencia || null

  const destinatarioNombre = envio.destinatario_nombre || 'No registrado'
  const destinatarioTelefono = envio.destinatario_telefono || null
  const destinatarioDocumento = envio.destinatario_documento || null

  const destinoTexto = envio.destino
    ? `${envio.destino.departamento} — ${envio.destino.localidad}`
    : 'No especificado'
  const diasEstimados = envio.destino?.dias_estimados
  const fechaRegistro = formatearFechaBolivia(envio.created_at || envio.fecha_registro)

  const tieneFlete = envio.costo_flete !== undefined && envio.costo_flete !== null
  const tieneMedioPago = Boolean(envio.medio_pago)

  const enlaceWhatsappDestinatario = construirEnlaceWhatsapp({
    telefono: destinatarioTelefono,
    codigoGuia,
    rol: 'destinatario',
    nombre: destinatarioNombre,
    destino: destinoTexto,
    estadoEtiqueta: metaEstado.etiqueta,
  })

  const enlaceWhatsappRemitente = construirEnlaceWhatsapp({
    telefono: remitenteTelefono,
    codigoGuia,
    rol: 'remitente',
    nombre: remitenteNombre,
    destino: destinoTexto,
    estadoEtiqueta: metaEstado.etiqueta,
  })

  const manejarImprimir = () => {
    window.print()
  }

  const contenidoModal = (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="guia-modal-titulo"
      className="guia-modal-portal fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-3 backdrop-blur-xs sm:p-6"
      onClick={(evento) => {
        if (evento.target === evento.currentTarget) {
          onClose?.()
        }
      }}
    >
      <div className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900">
        {/* Cabecera del modal (no se imprime) */}
        <div className="no-print flex items-center justify-between gap-3 border-b border-slate-200 bg-slate-50 px-4 py-3 sm:px-6 dark:border-slate-800 dark:bg-slate-950/60">
          <div className="min-w-0">
            <h2
              id="guia-modal-titulo"
              className="truncate text-base font-bold text-slate-900 dark:text-white"
            >
              Vista previa de Guía de Encomienda
            </h2>
            <p className="truncate font-mono text-xs text-slate-600 dark:text-slate-400">
              {codigoGuia}
            </p>
          </div>

          <button
            ref={botonCerrarRef}
            type="button"
            onClick={onClose}
            aria-label="Cerrar vista previa de guía"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-700 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Cuerpo desplazable con la guía imprimible */}
        <div className="overflow-y-auto p-3 sm:p-6">
          <article className="guia-imprimible rounded-xl border-2 border-slate-300 bg-white p-4 text-slate-900 sm:p-6 dark:border-slate-700">
            {/* Encabezado de guía */}
            <header className="flex flex-col justify-between gap-4 border-b-2 border-slate-200 pb-4 sm:flex-row sm:items-center">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-sky-700 text-white">
                  <Package className="h-6 w-6" aria-hidden="true" />
                </div>
                <div>
                  <p className="text-xl font-extrabold tracking-tight text-slate-900">EnviaSCZ</p>
                  <p className="text-xs font-medium text-slate-600">
                    Logística y Encomiendas Interdepartamentales — Bolivia
                  </p>
                </div>
              </div>

              <div className="flex flex-col items-start gap-1 sm:items-end">
                <span className="text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
                  Código de Guía
                </span>
                <p className="rounded-lg bg-slate-100 px-3 py-1 font-mono text-lg font-bold tracking-wider text-slate-950">
                  {codigoGuia}
                </p>
                <span className="text-xs text-slate-600">Emitida: {fechaRegistro}</span>
              </div>
            </header>

            {/* Bloque principal: Remitente, Destinatario y QR */}
            <div className="mt-4 grid grid-cols-1 gap-4 border-b border-slate-200 pb-4 sm:grid-cols-3">
              <div className="space-y-3 sm:col-span-2">
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                  <p className="text-[11px] font-bold tracking-wider text-slate-500 uppercase">
                    Remitente
                  </p>
                  <p className="mt-1 text-sm font-bold text-slate-900">{remitenteNombre}</p>
                  <p className="text-xs text-slate-700">Origen: {remitenteOrigen}</p>
                  {remitenteDocumento && (
                    <p className="text-xs text-slate-700">CI / NIT: {remitenteDocumento}</p>
                  )}
                  {remitenteTelefono && (
                    <p className="text-xs text-slate-700">Teléfono: {remitenteTelefono}</p>
                  )}
                  {remitenteDireccion && (
                    <p className="text-xs text-slate-600">{remitenteDireccion}</p>
                  )}
                </div>

                <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                  <p className="text-[11px] font-bold tracking-wider text-slate-500 uppercase">
                    Destinatario
                  </p>
                  <p className="mt-1 text-sm font-bold text-slate-900">{destinatarioNombre}</p>
                  <p className="text-xs font-semibold text-sky-900">Destino: {destinoTexto}</p>
                  {destinatarioDocumento && (
                    <p className="text-xs text-slate-700">Documento: {destinatarioDocumento}</p>
                  )}
                  {destinatarioTelefono && (
                    <p className="text-xs text-slate-700">Teléfono: {destinatarioTelefono}</p>
                  )}
                  {diasEstimados && (
                    <p className="text-xs text-slate-600">
                      Entrega estimada: {diasEstimados} {diasEstimados === 1 ? 'día hábil' : 'días hábiles'}
                    </p>
                  )}
                </div>
              </div>

              {/* Código QR real */}
              <div className="flex flex-col items-center justify-center rounded-lg border border-slate-200 bg-white p-3 text-center">
                <div className="rounded-lg border border-slate-200 bg-white p-2">
                  <QRCodeSVG
                    value={urlRastreoQr}
                    size={128}
                    level="M"
                    bgColor="#ffffff"
                    fgColor="#0f172a"
                    title={`Código QR para rastrear guía ${codigoGuia}`}
                  />
                </div>
                <p className="mt-2 text-xs font-semibold text-slate-800">
                  Escanea para rastrear
                </p>
                <p className="mt-0.5 max-w-full break-all font-mono text-[10px] text-slate-500">
                  /rastrear?guia={codigoGuia}
                </p>
              </div>
            </div>

            {/* Detalle del paquete y cobro */}
            <div className="mt-4 grid grid-cols-2 gap-3 text-xs sm:grid-cols-4">
              <div className="rounded-lg border border-slate-200 p-2.5">
                <span className="block text-[11px] font-semibold text-slate-500 uppercase">
                  Estado actual
                </span>
                <div className="mt-1">
                  <EstadoBadge estado={envio.estado} />
                </div>
              </div>

              <div className="rounded-lg border border-slate-200 p-2.5">
                <span className="block text-[11px] font-semibold text-slate-500 uppercase">
                  Modalidad
                </span>
                <p className="mt-1 text-sm font-bold text-slate-900">
                  {obtenerEtiquetaTarifa(envio.tipo_tarifa)}
                </p>
              </div>

              <div className="rounded-lg border border-slate-200 p-2.5">
                <span className="block text-[11px] font-semibold text-slate-500 uppercase">
                  Peso
                </span>
                <p className="mt-1 text-sm font-bold text-slate-900">
                  {Number(envio.peso_kg || 0).toFixed(2)} kg
                </p>
              </div>

              {tieneFlete ? (
                <div className="rounded-lg border border-sky-200 bg-sky-50 p-2.5">
                  <span className="block text-[11px] font-semibold text-sky-900 uppercase">
                    Total Flete
                  </span>
                  <p className="mt-1 text-base font-extrabold text-sky-950">
                    {formatearMonedaBs(envio.costo_flete)}
                  </p>
                </div>
              ) : (
                <div className="rounded-lg border border-slate-200 p-2.5">
                  <span className="block text-[11px] font-semibold text-slate-500 uppercase">
                    Plazo estimado
                  </span>
                  <p className="mt-1 text-sm font-bold text-slate-900">
                    {diasEstimados ? `${diasEstimados} día(s)` : '—'}
                  </p>
                </div>
              )}
            </div>

            <div className="mt-3 space-y-2 rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs">
              <div>
                <span className="font-semibold text-slate-600">Descripción del paquete: </span>
                <span className="text-slate-900">{envio.descripcion_paquete || '—'}</span>
              </div>

              {tieneMedioPago && (
                <div className="flex flex-wrap gap-x-4 gap-y-1">
                  <span>
                    <strong className="text-slate-600">Medio de pago:</strong>{' '}
                    <span className="text-slate-900">{obtenerEtiquetaPago(envio.medio_pago)}</span>
                  </span>
                  {envio.referencia_pago && (
                    <span>
                      <strong className="text-slate-600">Referencia:</strong>{' '}
                      <span className="font-mono text-slate-900">{envio.referencia_pago}</span>
                    </span>
                  )}
                </div>
              )}

              {envio.observaciones && (
                <div>
                  <span className="font-semibold text-slate-600">Observaciones: </span>
                  <span className="text-slate-900">{envio.observaciones}</span>
                </div>
              )}
            </div>

            <footer className="mt-4 flex flex-col justify-between gap-2 border-t border-dashed border-slate-300 pt-3 text-[11px] text-slate-600 sm:flex-row">
              <span>Conserve este comprobante para el retiro o reclamo de su encomienda.</span>
              <span className="font-semibold text-slate-800">EnviaSCZ — Bolivia</span>
            </footer>
          </article>
        </div>

        {/* Barra de acciones (no se imprime) */}
        <div className="no-print flex flex-col gap-2 border-t border-slate-200 bg-slate-50 px-4 py-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-end sm:px-6 dark:border-slate-800 dark:bg-slate-950/60">
          {enlaceWhatsappRemitente && (
            <a
              href={enlaceWhatsappRemitente}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-2.5 text-sm font-semibold text-emerald-900 transition-colors hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-200 dark:hover:bg-emerald-900/70"
            >
              <MessageCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Copia al Remitente</span>
            </a>
          )}

          {enlaceWhatsappDestinatario && (
            <a
              href={enlaceWhatsappDestinatario}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-emerald-700 dark:bg-emerald-500 dark:text-slate-950 dark:hover:bg-emerald-400"
            >
              <MessageCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>WhatsApp Destinatario</span>
            </a>
          )}

          <button
            type="button"
            onClick={manejarImprimir}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-sky-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-sky-700 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400"
          >
            <Printer className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Imprimir / Guardar PDF</span>
          </button>
        </div>
      </div>
    </div>
  )

  return createPortal(contenidoModal, document.body)
}
