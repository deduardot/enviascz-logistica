import {
  Building2,
  CheckCircle2,
  ClipboardList,
  Package,
  RotateCcw,
  Truck,
  Warehouse,
} from 'lucide-react'
import { obtenerMetaEstado } from '../utils/estadosEnvio'

const ICONOS_ESTADO = {
  ClipboardList,
  Warehouse,
  Truck,
  Building2,
  CheckCircle2,
  RotateCcw,
  Package,
}

export default function EstadoBadge({ estado, size = 'sm', className = '' }) {
  const meta = obtenerMetaEstado(estado)
  const Icono = ICONOS_ESTADO[meta.icono] || Package
  const tamanoClases =
    size === 'md' ? 'px-3 py-1 text-sm gap-1.5' : 'px-2.5 py-0.5 text-xs gap-1.5'

  return (
    <span
      className={`inline-flex items-center rounded-full border font-semibold whitespace-nowrap ${tamanoClases} ${meta.clasesBadge} ${className}`}
    >
      <Icono className={size === 'md' ? 'h-4 w-4 shrink-0' : 'h-3.5 w-3.5 shrink-0'} aria-hidden="true" />
      <span>{meta.etiqueta}</span>
    </span>
  )
}
