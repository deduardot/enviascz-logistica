<?php

namespace App\Http\Resources;

use App\Models\HistorialSeguimiento;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin HistorialSeguimiento
 */
class HistorialSeguimientoResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'envio_id' => $this->envio_id,
            'user_id' => $this->user_id,
            'usuario' => $this->whenLoaded('user', fn () => $this->user ? [
                'id' => $this->user->id,
                'name' => $this->user->name,
            ] : null),
            'estado_anterior' => $this->estado_anterior,
            'estado_nuevo' => $this->estado_nuevo,
            'ubicacion' => $this->ubicacion,
            'comentario' => $this->comentario,
            'created_at' => $this->created_at?->toISOString(),
        ];
    }
}
