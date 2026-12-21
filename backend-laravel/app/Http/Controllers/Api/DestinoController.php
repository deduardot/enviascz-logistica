<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreDestinoRequest;
use App\Http\Requests\UpdateDestinoRequest;
use App\Http\Resources\DestinoResource;
use App\Models\Destino;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\ValidationException;

class DestinoController extends Controller
{
    /**
     * Lista destinos con paginación (los operadores solo visualizan destinos activos).
     */
    public function index(Request $request): AnonymousResourceCollection
    {
        Gate::authorize('viewAny', Destino::class);

        $search = trim((string) $request->query('search', ''));
        $soloActivos = $request->user()->esOperador() || $request->boolean('solo_activos');

        $destinos = Destino::query()
            ->when($soloActivos, fn ($query) => $query->where('activo', true))
            ->when($search !== '', function ($query) use ($search): void {
                $termino = '%'.$search.'%';
                $query->where(function ($subQuery) use ($termino): void {
                    $subQuery->where('departamento', 'like', $termino)
                        ->orWhere('localidad', 'like', $termino);
                });
            })
            ->orderBy('departamento')
            ->orderBy('localidad')
            ->paginate(10);

        return DestinoResource::collection($destinos);
    }

    /**
     * Crea un nuevo destino interdepartamental o provincial (solo administrador).
     */
    public function store(StoreDestinoRequest $request): JsonResponse
    {
        Gate::authorize('create', Destino::class);

        $datos = $request->validated();
        $datos['activo'] = $datos['activo'] ?? true;

        $destino = Destino::create($datos);

        return (new DestinoResource($destino))
            ->response()
            ->setStatusCode(201);
    }

    /**
     * Muestra el detalle de un destino específico.
     */
    public function show(Destino $destino): DestinoResource
    {
        Gate::authorize('view', $destino);

        return new DestinoResource($destino);
    }

    /**
     * Actualiza un destino existente (solo administrador).
     */
    public function update(UpdateDestinoRequest $request, Destino $destino): DestinoResource
    {
        Gate::authorize('update', $destino);

        $destino->update($request->validated());

        return new DestinoResource($destino->fresh());
    }

    /**
     * Elimina un destino solo si no posee envíos asociados (solo administrador).
     *
     * @throws ValidationException
     */
    public function destroy(Destino $destino): JsonResponse
    {
        Gate::authorize('delete', $destino);

        if ($destino->envios()->exists()) {
            throw ValidationException::withMessages([
                'destino' => ['No se puede eliminar este destino porque tiene envíos asociados. Desactívelo en su lugar.'],
            ]);
        }

        $destino->delete();

        return response()->json([
            'message' => 'Destino eliminado correctamente.',
        ]);
    }
}
