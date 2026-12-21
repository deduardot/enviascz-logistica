<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\CambiarEstadoEnvioRequest;
use App\Http\Requests\StoreEnvioRequest;
use App\Http\Requests\UpdateEnvioRequest;
use App\Http\Resources\EnvioResource;
use App\Models\Cliente;
use App\Models\Destino;
use App\Models\Envio;
use App\Models\Incidencia;
use App\Services\EnvioService;
use App\Services\Tarifas\CotizadorFleteService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class EnvioController extends Controller
{
    public function __construct(
        private readonly EnvioService $envioService,
        private readonly CotizadorFleteService $cotizadorFlete,
    ) {}

    /**
     * Lista envíos con eager loading de cliente y destino, filtros y paginación.
     */
    public function index(Request $request): AnonymousResourceCollection
    {
        $search = trim((string) $request->query('search', ''));
        $estado = trim((string) $request->query('estado', ''));
        $tipoTarifa = trim((string) $request->query('tipo_tarifa', ''));

        $envios = Envio::query()
            ->with(['cliente', 'destino'])
            ->when($search !== '', function ($query) use ($search): void {
                $termino = '%'.$search.'%';
                $query->where(function ($subQuery) use ($termino): void {
                    $subQuery->where('codigo_guia', 'like', $termino)
                        ->orWhere('destinatario_nombre', 'like', $termino)
                        ->orWhere('destinatario_telefono', 'like', $termino)
                        ->orWhereHas('cliente', function ($clienteQuery) use ($termino): void {
                            $clienteQuery->where('nombre_razon_social', 'like', $termino)
                                ->orWhere('documento_ci_nit', 'like', $termino);
                        });
                });
            })
            ->when($estado !== '', fn ($query) => $query->where('estado', $estado))
            ->when($tipoTarifa !== '', fn ($query) => $query->where('tipo_tarifa', $tipoTarifa))
            ->latest('id')
            ->paginate(10);

        return EnvioResource::collection($envios);
    }

    /**
     * Muestra el detalle completo de un envío incluyendo historial de seguimiento e incidencias.
     */
    public function show(Envio $envio): EnvioResource
    {
        $envio->load([
            'cliente',
            'destino',
            'user',
            'historialSeguimientos' => fn ($query) => $query->with('user')->orderBy('created_at')->orderBy('id'),
            'incidencias' => fn ($query) => $query->with('user')->latest('id'),
        ]);

        return new EnvioResource($envio);
    }

    /**
     * Registra un nuevo envío delegando la lógica al servicio de dominio.
     */
    public function store(StoreEnvioRequest $request): JsonResponse
    {
        $envio = $this->envioService->registrarEnvio(
            $request->validated(),
            (int) $request->user()->id,
        );

        return (new EnvioResource($envio))
            ->response()
            ->setStatusCode(201);
    }

    /**
     * Actualiza un envío si se encuentra en estado registrado.
     */
    public function update(UpdateEnvioRequest $request, Envio $envio): EnvioResource
    {
        $envioActualizado = $this->envioService->actualizarEnvio(
            $envio,
            $request->validated(),
        );

        return new EnvioResource($envioActualizado);
    }

    /**
     * Elimina un envío si se encuentra en estado registrado.
     */
    public function destroy(Envio $envio): JsonResponse
    {
        $this->envioService->eliminarEnvio($envio);

        return response()->json([
            'message' => 'Envío eliminado correctamente.',
        ]);
    }

    /**
     * Avanza o cambia el estado de un envío registrando la trazabilidad en el historial.
     */
    public function cambiarEstado(CambiarEstadoEnvioRequest $request, Envio $envio): EnvioResource
    {
        $datos = $request->validated();

        $envioActualizado = $this->envioService->cambiarEstado(
            $envio,
            $datos['estado'],
            $datos['ubicacion'],
            $datos['comentario'],
            (int) $request->user()->id,
        );

        return new EnvioResource($envioActualizado);
    }

    /**
     * Calcula una vista previa del costo de flete en vivo sin registrar un envío.
     *
     * @throws ValidationException
     */
    public function cotizar(Request $request): JsonResponse
    {
        $datos = $request->validate(
            [
                'destino_id' => ['required', 'integer', 'exists:destinos,id'],
                'peso_kg' => ['required', 'numeric', 'min:0.1', 'max:500'],
                'tipo_tarifa' => ['required', 'string', Rule::in(array_keys((array) config('enviascz.tarifas', [])))],
            ],
            [
                'destino_id.required' => 'El destino es obligatorio para cotizar.',
                'destino_id.exists' => 'El destino seleccionado no existe.',
                'peso_kg.required' => 'El peso en kilogramos es obligatorio.',
                'peso_kg.numeric' => 'El peso debe ser un valor numérico.',
                'peso_kg.min' => 'El peso mínimo para cotizar es :min kg.',
                'peso_kg.max' => 'El peso máximo para cotizar es :max kg.',
                'tipo_tarifa.required' => 'El tipo de tarifa es obligatorio.',
                'tipo_tarifa.in' => 'El tipo de tarifa seleccionado no es válido.',
            ],
        );

        $destino = Destino::findOrFail((int) $datos['destino_id']);

        if (! $destino->activo) {
            throw ValidationException::withMessages([
                'destino_id' => ['El destino seleccionado no se encuentra activo.'],
            ]);
        }

        $pesoKg = round((float) $datos['peso_kg'], 2);
        $tarifaBase = (float) $destino->tarifa_base;
        $costoFlete = $this->cotizadorFlete->cotizar($tarifaBase, $pesoKg, (string) $datos['tipo_tarifa']);

        return response()->json([
            'destino' => [
                'id' => $destino->id,
                'departamento' => $destino->departamento,
                'localidad' => $destino->localidad,
                'dias_estimados' => (int) $destino->dias_estimados,
            ],
            'tarifa_base' => $tarifaBase,
            'peso_kg' => $pesoKg,
            'tipo_tarifa' => $datos['tipo_tarifa'],
            'costo_flete' => $costoFlete,
            'moneda' => 'BOB',
        ]);
    }

    /**
     * Devuelve los KPIs operativos reales para el panel principal.
     */
    public function resumenDashboard(): JsonResponse
    {
        $conteoPorEstado = Envio::query()
            ->selectRaw('estado, COUNT(*) as total')
            ->groupBy('estado')
            ->pluck('total', 'estado')
            ->map(fn ($valor): int => (int) $valor)
            ->all();

        return response()->json([
            'envios_hoy' => Envio::query()->whereDate('created_at', today())->count(),
            'envios_en_transito' => $conteoPorEstado[Envio::ESTADO_EN_TRANSITO] ?? 0,
            'envios_entregados' => $conteoPorEstado[Envio::ESTADO_ENTREGADO] ?? 0,
            'incidencias_abiertas' => Incidencia::query()
                ->where('estado_resolucion', Incidencia::ESTADO_ABIERTA)
                ->count(),
            'total_envios' => array_sum($conteoPorEstado),
            'total_clientes' => Cliente::query()->count(),
            'destinos_activos' => Destino::query()->where('activo', true)->count(),
            'por_estado' => $conteoPorEstado,
        ]);
    }
}
