<?php

namespace App\Integrations\Pagos;

/**
 * SDK externo simulado de billetera móvil en Bolivia (interfaz de tercero intocable).
 * Nota: recibe primero la descripción y luego el monto en bolivianos (orden de parámetros invertido).
 */
class BilleteraMovilSdk
{
    /**
     * Ejecuta un pago por billetera móvil y retorna el formato nativo del proveedor.
     *
     * @return array{ok: bool, codigo_operacion: string, monto_bs: float, detalle: string, plataforma: string}
     */
    public function ejecutarPago(string $descripcion, float $totalBolivianos): array
    {
        $exitoso = $totalBolivianos > 0;

        return [
            'ok' => $exitoso,
            'codigo_operacion' => $exitoso ? 'BM-' . strtoupper(bin2hex(random_bytes(5))) : '',
            'monto_bs' => round($totalBolivianos, 2),
            'detalle' => $descripcion,
            'plataforma' => 'Billetera Móvil Bolivia',
        ];
    }
}
