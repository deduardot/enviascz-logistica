<?php

namespace App\Services\Pagos;

use App\Contracts\PasarelaPago;

/**
 * Pasarela de cobro en efectivo en ventanilla de agencia.
 */
class PagoEfectivo implements PasarelaPago
{
    /**
     * Registra el cobro en efectivo y genera un comprobante interno de caja.
     *
     * @return array{exitoso: bool, referencia: string, proveedor: string}
     */
    public function cobrar(float $montoBs, string $concepto): array
    {
        $exitoso = $montoBs > 0;

        return [
            'exitoso' => $exitoso,
            'referencia' => $exitoso ? 'EFE-' . strtoupper(bin2hex(random_bytes(4))) : '',
            'proveedor' => 'Caja Efectivo EnviaSCZ',
        ];
    }
}
