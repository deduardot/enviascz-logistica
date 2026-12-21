<?php

namespace App\Domain\Envios\Estados;

use App\Models\Envio;

/**
 * Estado operativo cuando la encomienda se encuentra en transporte interdepartamental o provincial.
 */
class EnTransito extends EstadoEnvioBase
{
    public function codigo(): string
    {
        return Envio::ESTADO_EN_TRANSITO;
    }

    public function etiqueta(): string
    {
        return 'En Tránsito';
    }

    public function transicionesPermitidas(): array
    {
        return [
            Envio::ESTADO_EN_AGENCIA,
            Envio::ESTADO_DEVUELTO,
        ];
    }
}
