<?php

namespace App\Services\Pagos;

use App\Contracts\PasarelaPago;
use App\Integrations\Pagos\BilleteraMovilSdk;

/**
 * Pasarela de cobro mediante billetera móvil.
 * Decisión arquitectónica: traduce el contrato unificado hacia el orden invertido de parámetros
 * y la estructura de salida del SDK externo de billetera móvil.
 */
class BilleteraMovilPago implements PasarelaPago
{
    public function __construct(
        private readonly BilleteraMovilSdk $sdk,
    ) {}

    /**
     * Invierte argumentos para BilleteraMovilSdk y normaliza la respuesta al contrato interno.
     *
     * @return array{exitoso: bool, referencia: string, proveedor: string}
     */
    public function cobrar(float $montoBs, string $concepto): array
    {
        $respuesta = $this->sdk->ejecutarPago($concepto, round($montoBs, 2));

        return [
            'exitoso' => (bool) ($respuesta['ok'] ?? false),
            'referencia' => (string) ($respuesta['codigo_operacion'] ?? ''),
            'proveedor' => (string) ($respuesta['plataforma'] ?? 'Billetera Móvil'),
        ];
    }
}
