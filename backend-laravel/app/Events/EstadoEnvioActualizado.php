<?php

namespace App\Events;

use App\Models\Envio;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Queue\SerializesModels;

/**
 * Evento de dominio emitido cada vez que se registra o cambia el estado de un envío.
 * Decisión arquitectónica: desacopla la operación principal del envío de la escritura
 * en la bitácora de auditoría mediante el sistema nativo de eventos de Laravel.
 */
class EstadoEnvioActualizado
{
    use Dispatchable, SerializesModels;

    public function __construct(
        public readonly Envio $envio,
        public readonly ?string $estadoAnterior,
        public readonly string $estadoNuevo,
        public readonly string $ubicacion,
        public readonly string $comentario,
        public readonly ?int $userId,
    ) {}
}
