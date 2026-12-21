<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\ResolverIncidenciaRequest;
use App\Http\Requests\StoreIncidenciaRequest;
use App\Http\Resources\IncidenciaResource;
use App\Models\Incidencia;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\Gate;

class IncidenciaController extends Controller
{
    /**
     * Lista incidencias con eager loading del envío asociado y paginación.
     */
    public function index(Request $request): AnonymousResourceCollection
    {
        Gate::authorize('viewAny', Incidencia::class);

        $estadoResolucion = trim((string) $request->query('estado_resolucion', ''));
        $tipo = trim((string) $request->query('tipo', ''));
        $envioId = $request->query('envio_id');

        $incidencias = Incidencia::query()
            ->with(['envio', 'user'])
            ->when($estadoResolucion !== '', fn ($query) => $query->where('estado_resolucion', $estadoResolucion))
            ->when($tipo !== '', fn ($query) => $query->where('tipo', $tipo))
            ->when($envioId !== null && $envioId !== '', fn ($query) => $query->where('envio_id', (int) $envioId))
            ->latest('id')
            ->paginate(10);

        return IncidenciaResource::collection($incidencias);
    }

    /**
     * Registra una nueva incidencia operativa sobre un envío.
     */
    public function store(StoreIncidenciaRequest $request): JsonResponse
    {
        Gate::authorize('create', Incidencia::class);

        $datos = $request->validated();

        $incidencia = Incidencia::create([
            'envio_id' => (int) $datos['envio_id'],
            'user_id' => (int) $request->user()->id,
            'tipo' => $datos['tipo'],
            'descripcion' => $datos['descripcion'],
            'estado_resolucion' => Incidencia::ESTADO_ABIERTA,
        ]);

        $incidencia->load(['envio', 'user']);

        return (new IncidenciaResource($incidencia))
            ->response()
            ->setStatusCode(201);
    }

    /**
     * Actualiza o resuelve una incidencia (solo administrador).
     */
    public function update(ResolverIncidenciaRequest $request, Incidencia $incidencia): IncidenciaResource
    {
        Gate::authorize('update', $incidencia);

        $incidencia->update($request->validated());
        $incidencia->load(['envio', 'user']);

        return new IncidenciaResource($incidencia);
    }
}
