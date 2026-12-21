<?php

namespace App\Http\Resources;

use App\Domain\Envios\Estados\FlujoEstadoEnvio;
use App\Models\Envio;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin Envio
 */
class EnvioResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $estadoActual = app(FlujoEstadoEnvio::class)->resolver((string) $this->estado);

        return [
            'id' => $this->id,
            'codigo_guia' => $this->codigo_guia,
            'cliente_id' => $this->cliente_id,
            'destino_id' => $this->destino_id,
            'user_id' => $this->user_id,
            'destinatario_nombre' => $this->destinatario_nombre,
            'destinatario_telefono' => $this->destinatario_telefono,
            'destinatario_documento' => $this->destinatario_documento,
            'descripcion_paquete' => $this->descripcion_paquete,
            'peso_kg' => (float) $this->peso_kg,
            'tipo_tarifa' => $this->tipo_tarifa,
            'medio_pago' => $this->medio_pago,
            'referencia_pago' => $this->referencia_pago,
            'costo_flete' => (float) $this->costo_flete,
            'estado' => $this->estado,
            'estado_etiqueta' => $estadoActual->etiqueta(),
            'transiciones_disponibles' => $estadoActual->transicionesPermitidas(),
            'permite_edicion' => $estadoActual->permiteModificacion(),
            'observaciones' => $this->observaciones,
            'cliente' => new ClienteResource($this->whenLoaded('cliente')),
            'destino' => new DestinoResource($this->whenLoaded('destino')),
            'usuario' => new UserResource($this->whenLoaded('user')),
            'historial_seguimientos' => HistorialSeguimientoResource::collection($this->whenLoaded('historialSeguimientos')),
            'incidencias' => IncidenciaResource::collection($this->whenLoaded('incidencias')),
            'created_at' => $this->created_at?->toISOString(),
            'updated_at' => $this->updated_at?->toISOString(),
        ];
    }
}
