<?php

namespace App\Integrations\Pagos;

/**
 * SDK externo simulado de cobro bancario por QR en Bolivia (interfaz de tercero intocable).
 * Recibe montos expresados estrictamente en centavos enteros.
 */
class QrBancoSdk
{
    /**
     * Ejecuta un cobro QR en centavos enteros y retorna el formato nativo del proveedor bancario.
     *
     * @return array{status: string, transaction_id: string, amount_cents: int, glosa: string, bank: string}
     */
    public function cobrarCentavos(int $montoCentavos, string $glosa): array
    {
        $aprobado = $montoCentavos > 0;

        return [
            'status' => $aprobado ? 'APPROVED' : 'REJECTED',
            'transaction_id' => $aprobado ? 'QR-BNB-' . strtoupper(bin2hex(random_bytes(5))) : '',
            'amount_cents' => $montoCentavos,
            'glosa' => $glosa,
            'bank' => 'Banco Nacional de Bolivia QR',
        ];
    }
}
