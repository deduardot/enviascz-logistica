export const PESO_INCLUIDO_KG = 1
export const RECARGO_POR_KG_ADICIONAL = 4
export const RECARGO_FRAGIL_BS = 15

export const TARIFAS_OPCIONES = [
  { valor: 'estandar', etiqueta: 'Estándar', descripcion: 'Tarifa base + Bs. 4/kg extra' },
  { valor: 'express', etiqueta: 'Express', descripcion: 'Prioridad de despacho (+50%)' },
  { valor: 'fragil', etiqueta: 'Frágil', descripcion: 'Manipulación especial (+Bs. 15.00)' },
  { valor: 'contraentrega', etiqueta: 'Contraentrega', descripcion: 'Cobro al entregar (+10%)' },
]

export const MEDIOS_PAGO_OPCIONES = [
  { valor: 'efectivo', etiqueta: 'Efectivo en agencia' },
  { valor: 'qr_banco', etiqueta: 'QR Bancario' },
  { valor: 'billetera_movil', etiqueta: 'Billetera Móvil' },
]

const CALCULADORES_TARIFA = {
  estandar: (subtotal) => subtotal * 1.0,
  express: (subtotal) => subtotal * 1.5,
  fragil: (subtotal) => subtotal + RECARGO_FRAGIL_BS,
  contraentrega: (subtotal) => subtotal * 1.1,
}

export function calcularRecargoPeso(pesoKg) {
  const peso = Number(pesoKg)
  if (!Number.isFinite(peso) || peso <= PESO_INCLUIDO_KG) {
    return 0
  }

  return Math.round(((peso - PESO_INCLUIDO_KG) * RECARGO_POR_KG_ADICIONAL + Number.EPSILON) * 100) / 100
}

export function calcularFleteLocal(tarifaBase, pesoKg, tipoTarifa = 'estandar') {
  const base = Number(tarifaBase)
  const peso = Number(pesoKg)
  const calculador = CALCULADORES_TARIFA[tipoTarifa]

  if (!calculador || !Number.isFinite(base) || base <= 0 || !Number.isFinite(peso) || peso < 0.1 || peso > 500) {
    return null
  }

  const subtotal = base + calcularRecargoPeso(peso)
  const total = calculador(subtotal)

  return Math.round((total + Number.EPSILON) * 100) / 100
}
