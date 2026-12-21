<?php

namespace App\Domain\Envios\Estados;

use App\Models\Envio;

/**
 * Estado operativo cuando la encomienda fue ingresada al almacén de despacho.
 */
class EnAlmacen extends EstadoEnvioBase
{
    public function codigo(): string
    {
        return Envio::ESTADO_EN_ALMACEN;
    }

    public function etiqueta(): string
    {
        return 'En Almacén';
    }

    public function transicionesPermitidas(): array
    {
        return [
            Envio::ESTADO_EN_TRANSITO,
            Envio::ESTADO_DEVUELTO,
        ];
    }
}
