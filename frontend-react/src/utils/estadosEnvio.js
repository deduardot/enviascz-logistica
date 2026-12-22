export const ESTADOS_ENVIO = {
  registrado: {
    codigo: 'registrado',
    etiqueta: 'Registrado',
    icono: 'ClipboardList',
    siguientePaso: 'Ingresar la encomienda al almacén de despacho.',
    clasesBadge:
      'bg-sky-100 text-sky-900 border-sky-300 dark:bg-sky-950/80 dark:text-sky-200 dark:border-sky-800',
    clasesPunto: 'bg-sky-600 dark:bg-sky-400',
  },
  en_almacen: {
    codigo: 'en_almacen',
    etiqueta: 'En Almacén',
    icono: 'Warehouse',
    siguientePaso: 'Consolidar y despachar en transporte hacia destino.',
    clasesBadge:
      'bg-indigo-100 text-indigo-900 border-indigo-300 dark:bg-indigo-950/80 dark:text-indigo-200 dark:border-indigo-800',
    clasesPunto: 'bg-indigo-600 dark:bg-indigo-400',
  },
  en_transito: {
    codigo: 'en_transito',
    etiqueta: 'En Tránsito',
    icono: 'Truck',
    siguientePaso: 'Registrar arribo a la agencia de destino.',
    clasesBadge:
      'bg-amber-100 text-amber-900 border-amber-300 dark:bg-amber-950/80 dark:text-amber-200 dark:border-amber-800',
    clasesPunto: 'bg-amber-600 dark:bg-amber-400',
  },
  en_agencia: {
    codigo: 'en_agencia',
    etiqueta: 'En Agencia',
    icono: 'Building2',
    siguientePaso: 'Confirmar entrega final al destinatario con documento.',
    clasesBadge:
      'bg-purple-100 text-purple-900 border-purple-300 dark:bg-purple-950/80 dark:text-purple-200 dark:border-purple-800',
    clasesPunto: 'bg-purple-600 dark:bg-purple-400',
  },
  entregado: {
    codigo: 'entregado',
    etiqueta: 'Entregado',
    icono: 'CheckCircle2',
    siguientePaso: 'Envío completado satisfactoriamente.',
    clasesBadge:
      'bg-emerald-100 text-emerald-900 border-emerald-300 dark:bg-emerald-950/80 dark:text-emerald-200 dark:border-emerald-800',
    clasesPunto: 'bg-emerald-600 dark:bg-emerald-400',
  },
  devuelto: {
    codigo: 'devuelto',
    etiqueta: 'Devuelto',
    icono: 'RotateCcw',
    siguientePaso: 'Encomienda devuelta al remitente (proceso cerrado).',
    clasesBadge:
      'bg-rose-100 text-rose-900 border-rose-300 dark:bg-rose-950/80 dark:text-rose-200 dark:border-rose-800',
    clasesPunto: 'bg-rose-600 dark:bg-rose-400',
  },
}

export const ORDEN_FLUJO_ESTADOS = [
  'registrado',
  'en_almacen',
  'en_transito',
  'en_agencia',
  'entregado',
]

export function obtenerMetaEstado(codigoEstado) {
  return (
    ESTADOS_ENVIO[codigoEstado] || {
      codigo: String(codigoEstado ?? 'desconocido'),
      etiqueta: String(codigoEstado ?? 'Desconocido'),
      icono: 'Package',
      siguientePaso: 'Sin información disponible.',
      clasesBadge:
        'bg-slate-100 text-slate-900 border-slate-300 dark:bg-slate-800 dark:text-slate-200 dark:border-slate-700',
      clasesPunto: 'bg-slate-500 dark:bg-slate-400',
    }
  )
}
