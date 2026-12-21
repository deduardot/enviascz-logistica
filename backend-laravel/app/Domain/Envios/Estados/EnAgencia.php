<?php

namespace App\Domain\Envios\Estados;

use App\Models\Envio;

/**
 * Estado operativo cuando la encomienda arribó a la agencia destino lista para retiro o entrega.
 */
class EnAgencia extends EstadoEnvioBase
{
    public function codigo(): string
    {
        return Envio::ESTADO_EN_AGENCIA;
    }

    public function etiqueta(): string
    {
        return 'En Agencia';
    }

    public function transicionesPermitidas(): array
    {
        return [
            Envio::ESTADO_ENTREGADO,
            Envio::ESTADO_DEVUELTO,
        ];
    }
}
