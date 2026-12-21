<?php

namespace App\Domain\Envios\Estados;

use App\Contracts\EstadoEnvio;

/**
 * Clase base abstracta para los estados del ciclo de vida de un envío.
 */
abstract class EstadoEnvioBase implements EstadoEnvio
{
    public function puedeAvanzarA(string $nuevoEstado): bool
    {
        return in_array($nuevoEstado, $this->transicionesPermitidas(), true);
    }

    public function permiteModificacion(): bool
    {
        return false;
    }
}
