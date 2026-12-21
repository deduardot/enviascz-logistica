<?php

namespace App\Http\Resources;

use App\Domain\Envios\Estados\FlujoEstadoEnvio;
use App\Models\Envio;
use App\Models\HistorialSeguimiento;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Recurso de salida pública para el rastreo de encomiendas sin autenticación.
 * Omite datos sensibles: documento_ci_nit, destinatario_documento, user_id y teléfonos completos.
 *
 * @mixin Envio
 */
class RastreoPublicoResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $estadoActual = app(FlujoEstadoEnvio::class)->resolver((string) $this->estado);

        return [
            'codigo_guia' => $this->codigo_guia,
            'estado' => $this->estado,
            'estado_etiqueta' => $estadoActual->etiqueta(),
            'remitente_nombre' => $this->cliente?->nombre_razon_social,
            'origen_departamento' => $this->cliente?->departamento ?? 'Santa Cruz',
            'destino' => $this->destino ? [
                'departamento' => $this->destino->departamento,
                'localidad' => $this->destino->localidad,
                'dias_estimados' => (int) $this->destino->dias_estimados,
            ] : null,
            'destinatario_nombre' => $this->destinatario_nombre,
            'descripcion_paquete' => $this->descripcion_paquete,
            'peso_kg' => (float) $this->peso_kg,
            'tipo_tarifa' => $this->tipo_tarifa,
            'fecha_registro' => $this->created_at?->toISOString(),
            'ultima_actualizacion' => $this->updated_at?->toISOString(),
            'historial_seguimientos' => $this->whenLoaded('historialSeguimientos', function () {
                return $this->historialSeguimientos->map(
                    fn (HistorialSeguimiento $registro): array => [
                        'estado_anterior' => $registro->estado_anterior,
                        'estado_nuevo' => $registro->estado_nuevo,
                        'ubicacion' => $registro->ubicacion,
                        'comentario' => $registro->comentario,
                        'created_at' => $registro->created_at?->toISOString(),
                    ],
                )->values();
            }),
        ];
    }
}
