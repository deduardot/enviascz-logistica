<?php

namespace App\Services\Pagos;

use App\Contracts\PasarelaPago;
use App\Integrations\Pagos\QrBancoSdk;

/**
 * Pasarela de cobro mediante QR bancario interbancario.
 * Decisión arquitectónica: traduce el contrato unificado en bolivianos hacia la firma
 * en centavos enteros requerida por el SDK bancario externo, normalizando su respuesta.
 */
class QrBancoPago implements PasarelaPago
{
    public function __construct(
        private readonly QrBancoSdk $sdk,
    ) {}

    /**
     * Convierte bolivianos a centavos enteros, invoca QrBancoSdk y normaliza la respuesta.
     *
     * @return array{exitoso: bool, referencia: string, proveedor: string}
     */
    public function cobrar(float $montoBs, string $concepto): array
    {
        $montoCentavos = (int) round($montoBs * 100);
        $respuesta = $this->sdk->cobrarCentavos($montoCentavos, $concepto);

        return [
            'exitoso' => ($respuesta['status'] ?? '') === 'APPROVED',
            'referencia' => (string) ($respuesta['transaction_id'] ?? ''),
            'proveedor' => (string) ($respuesta['bank'] ?? 'QR Banco'),
        ];
    }
}
