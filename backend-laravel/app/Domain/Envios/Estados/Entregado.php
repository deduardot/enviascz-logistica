<?php

namespace App\Domain\Envios\Estados;

use App\Models\Envio;

/**
 * Estado terminal cuando la encomienda fue entregada conforme al destinatario.
 */
class Entregado extends EstadoEnvioBase
{
    public function codigo(): string
    {
        return Envio::ESTADO_ENTREGADO;
    }

    public function etiqueta(): string
    {
        return 'Entregado';
    }

    public function transicionesPermitidas(): array
    {
        return [];
    }
}
