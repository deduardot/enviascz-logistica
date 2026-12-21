<?php

namespace App\Contracts;

/**
 * Contrato unificado para el procesamiento de cobros mediante distintos medios de pago.
 * Decisión arquitectónica: estandariza la firma de cobro frente a integraciones externas heterogéneas.
 */
interface PasarelaPago
{
    /**
     * Ejecuta el cobro del envío y devuelve el resultado normalizado.
     *
     * @return array{exitoso: bool, referencia: string, proveedor: string}
     */
    public function cobrar(float $montoBs, string $concepto): array;
}
