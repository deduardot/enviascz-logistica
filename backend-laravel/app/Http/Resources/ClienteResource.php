<?php

namespace App\Http\Resources;

use App\Models\Cliente;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin Cliente
 */
class ClienteResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'tipo_cliente' => $this->tipo_cliente,
            'nombre_razon_social' => $this->nombre_razon_social,
            'documento_ci_nit' => $this->documento_ci_nit,
            'telefono' => $this->telefono,
            'departamento' => $this->departamento,
            'direccion_referencia' => $this->direccion_referencia,
            'created_at' => $this->created_at?->toISOString(),
            'updated_at' => $this->updated_at?->toISOString(),
        ];
    }
}
