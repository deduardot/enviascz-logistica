<?php

namespace App\Listeners;

use App\Events\EstadoEnvioActualizado;
use App\Models\HistorialSeguimiento;

/**
 * Oyente encargado de persistir la bitácora inmutable de custodia en historial_seguimientos.
 * Decisión arquitectónica: reacciona de forma desacoplada al evento EstadoEnvioActualizado
 * para mantener trazabilidad auditable sin acoplar el servicio de envíos al historial.
 */
class RegistrarHistorialCustodia
{
    /**
     * Inserta el registro inmutable de seguimiento correspondiente al cambio de estado.
     */
    public function handle(EstadoEnvioActualizado $event): void
    {
        HistorialSeguimiento::create([
            'envio_id' => $event->envio->id,
            'user_id' => $event->userId,
            'estado_anterior' => $event->estadoAnterior,
            'estado_nuevo' => $event->estadoNuevo,
            'ubicacion' => $event->ubicacion,
            'comentario' => $event->comentario,
        ]);
    }
}
