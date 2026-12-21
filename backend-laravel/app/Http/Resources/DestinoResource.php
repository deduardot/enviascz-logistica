<?php

namespace App\Http\Resources;

use App\Models\Destino;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin Destino
 */
class DestinoResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'departamento' => $this->departamento,
            'localidad' => $this->localidad,
            'tarifa_base' => (float) $this->tarifa_base,
            'dias_estimados' => (int) $this->dias_estimados,
            'activo' => (bool) $this->activo,
            'created_at' => $this->created_at?->toISOString(),
            'updated_at' => $this->updated_at?->toISOString(),
        ];
    }
}
