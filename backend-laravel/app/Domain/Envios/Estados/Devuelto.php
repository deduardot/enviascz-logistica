<?php

namespace App\Domain\Envios\Estados;

use App\Models\Envio;

/**
 * Estado terminal cuando la encomienda fue devuelta al remitente.
 */
class Devuelto extends EstadoEnvioBase
{
    public function codigo(): string
    {
        return Envio::ESTADO_DEVUELTO;
    }

    public function etiqueta(): string
    {
        return 'Devuelto';
    }

    public function transicionesPermitidas(): array
    {
        return [];
    }
}
