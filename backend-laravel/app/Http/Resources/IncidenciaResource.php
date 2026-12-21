<?php

namespace App\Http\Resources;

use App\Models\Incidencia;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin Incidencia
 */
class IncidenciaResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'envio_id' => $this->envio_id,
            'envio' => $this->whenLoaded('envio', fn () => $this->envio ? [
                'id' => $this->envio->id,
                'codigo_guia' => $this->envio->codigo_guia,
                'estado' => $this->envio->estado,
                'destinatario_nombre' => $this->envio->destinatario_nombre,
            ] : null),
            'user_id' => $this->user_id,
            'usuario' => $this->whenLoaded('user', fn () => $this->user ? [
                'id' => $this->user->id,
                'name' => $this->user->name,
            ] : null),
            'tipo' => $this->tipo,
            'descripcion' => $this->descripcion,
            'estado_resolucion' => $this->estado_resolucion,
            'resolucion' => $this->resolucion,
            'created_at' => $this->created_at?->toISOString(),
            'updated_at' => $this->updated_at?->toISOString(),
        ];
    }
}
