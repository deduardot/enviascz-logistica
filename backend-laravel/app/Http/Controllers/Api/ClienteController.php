<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreClienteRequest;
use App\Http\Requests\UpdateClienteRequest;
use App\Http\Resources\ClienteResource;
use App\Models\Cliente;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Validation\ValidationException;

class ClienteController extends Controller
{
    /**
     * Lista clientes remitentes con búsqueda por nombre, CI/NIT o teléfono y paginación.
     */
    public function index(Request $request): AnonymousResourceCollection
    {
        $search = trim((string) $request->query('search', ''));
        $tipoCliente = trim((string) $request->query('tipo_cliente', ''));

        $clientes = Cliente::query()
            ->when($search !== '', function ($query) use ($search): void {
                $termino = '%'.$search.'%';
                $query->where(function ($subQuery) use ($termino): void {
                    $subQuery->where('nombre_razon_social', 'like', $termino)
                        ->orWhere('documento_ci_nit', 'like', $termino)
                        ->orWhere('telefono', 'like', $termino);
                });
            })
            ->when($tipoCliente !== '', fn ($query) => $query->where('tipo_cliente', $tipoCliente))
            ->latest('id')
            ->paginate(10);

        return ClienteResource::collection($clientes);
    }

    /**
     * Registra un nuevo cliente remitente.
     */
    public function store(StoreClienteRequest $request): JsonResponse
    {
        $cliente = Cliente::create($request->validated());

        return (new ClienteResource($cliente))
            ->response()
            ->setStatusCode(201);
    }

    /**
     * Muestra el detalle de un cliente remitente.
     */
    public function show(Cliente $cliente): ClienteResource
    {
        return new ClienteResource($cliente);
    }

    /**
     * Actualiza los datos de un cliente remitente.
     */
    public function update(UpdateClienteRequest $request, Cliente $cliente): ClienteResource
    {
        $cliente->update($request->validated());

        return new ClienteResource($cliente->fresh());
    }

    /**
     * Elimina un cliente remitente solo si no posee envíos asociados.
     *
     * @throws ValidationException
     */
    public function destroy(Cliente $cliente): JsonResponse
    {
        if ($cliente->envios()->exists()) {
            throw ValidationException::withMessages([
                'cliente' => ['No se puede eliminar este cliente porque tiene envíos registrados en el sistema.'],
            ]);
        }

        $cliente->delete();

        return response()->json([
            'message' => 'Cliente eliminado correctamente.',
        ]);
    }
}
