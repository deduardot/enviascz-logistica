<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\RastreoPublicoResource;
use App\Models\Envio;
use Illuminate\Http\JsonResponse;

class RastreoPublicoController extends Controller
{
    /**
     * Consulta pública de rastreo por código de guía sin exponer datos sensibles.
     */
    public function show(string $codigoGuia): RastreoPublicoResource|JsonResponse
    {
        $codigoNormalizado = strtoupper(trim($codigoGuia));

        $envio = Envio::query()
            ->with([
                'cliente',
                'destino',
                'historialSeguimientos' => fn ($query) => $query->orderBy('created_at')->orderBy('id'),
            ])
            ->where('codigo_guia', $codigoNormalizado)
            ->first();

        if (! $envio) {
            return response()->json([
                'message' => 'No se encontró ningún envío con el código de guía proporcionado.',
            ], 404);
        }

        return new RastreoPublicoResource($envio);
    }
}
