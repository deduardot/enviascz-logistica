import { esTelefonoBolivianoValido } from './validacionesEnvio'

export function formatearMonedaBs(monto) {
  const numero = Number(monto)
  if (!Number.isFinite(numero)) {
    return 'Bs. 0.00'
  }

  return `Bs. ${numero.toFixed(2)}`
}

export function formatearFechaBolivia(fechaIso) {
  if (!fechaIso) {
    return '—'
  }

  const fecha = new Date(fechaIso)
  if (Number.isNaN(fecha.getTime())) {
    return '—'
  }

  try {
    return new Intl.DateTimeFormat('es-BO', {
      timeZone: 'America/La_Paz',
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(fecha)
  } catch {
    return fecha.toLocaleString('es-BO')
  }
}

export function construirUrlRastreo(codigoGuia, origin) {
  const base =
    origin ??
    (typeof window !== 'undefined' && window.location?.origin
      ? window.location.origin
      : 'http://localhost:5173')

  const baseLimpia = String(base).replace(/\/+$/, '')
  const codigoLimpio = encodeURIComponent(String(codigoGuia ?? '').trim().toUpperCase())

  return `${baseLimpia}/rastrear?guia=${codigoLimpio}`
}

export function construirEnlaceWhatsapp({
  telefono,
  codigoGuia,
  rol = 'destinatario',
  nombre = '',
  destino = '',
  estadoEtiqueta = '',
  origin,
}) {
  const telefonoLimpio = String(telefono ?? '').trim()
  if (!esTelefonoBolivianoValido(telefonoLimpio) || !String(codigoGuia ?? '').trim()) {
    return null
  }

  const codigo = String(codigoGuia).trim().toUpperCase()
  const urlRastreo = construirUrlRastreo(codigo, origin)
  const saludo = nombre ? `Hola ${nombre}, ` : 'Hola, '
  const detalleDestino = destino ? ` con destino a ${destino}` : ''
  const detalleEstado = estadoEtiqueta ? ` Estado actual: ${estadoEtiqueta}.` : ''

  const mensaje =
    rol === 'remitente'
      ? `${saludo}tu encomienda en EnviaSCZ${detalleDestino} fue registrada con la guía ${codigo}.${detalleEstado} Sigue el recorrido en tiempo real aquí: ${urlRastreo}`
      : `${saludo}tienes una encomienda en camino por EnviaSCZ${detalleDestino} con la guía ${codigo}.${detalleEstado} Puedes rastrearla en tiempo real aquí: ${urlRastreo}`

  return `https://wa.me/591${telefonoLimpio}?text=${encodeURIComponent(mensaje)}`
}
