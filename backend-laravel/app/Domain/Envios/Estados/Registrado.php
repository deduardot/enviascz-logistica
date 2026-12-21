<?php

namespace App\Domain\Envios\Estados;

use App\Models\Envio;

/**
 * Estado inicial del envío. Es el único estado que permite editar o eliminar la encomienda.
 */
class Registrado extends EstadoEnvioBase
{
    public function codigo(): string
    {
        return Envio::ESTADO_REGISTRADO;
    }

    public function etiqueta(): string
    {
        return 'Registrado';
    }

    public function transicionesPermitidas(): array
    {
        return [
            Envio::ESTADO_EN_ALMACEN,
            Envio::ESTADO_DEVUELTO,
        ];
    }

    public function permiteModificacion(): bool
    {
        return true;
    }
}
