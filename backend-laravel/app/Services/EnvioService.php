<?php

namespace App\Services;

use App\Domain\Envios\Estados\FlujoEstadoEnvio;
use App\Events\EstadoEnvioActualizado;
use App\Models\Destino;
use App\Models\Envio;
use App\Services\Pagos\ProcesadorPagoService;
use App\Services\Tarifas\CotizadorFleteService;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/**
 * Servicio de aplicación para el ciclo completo de gestión de envíos y encomiendas.
 * Orquesta cotización de fletes, cobro, control de transiciones de estado y auditoría desacoplada.
 */
class EnvioService
{
    /** @var list<string> */
    private const CAMPOS_EDITABLES = [
        'cliente_id',
        'destino_id',
        'destinatario_nombre',
        'destinatario_telefono',
        'destinatario_documento',
        'descripcion_paquete',
        'peso_kg',
        'tipo_tarifa',
        'medio_pago',
        'referencia_pago',
        'observaciones',
    ];

    public function __construct(
        private readonly CotizadorFleteService $cotizadorFlete,
        private readonly ProcesadorPagoService $procesadorPago,
        private readonly FlujoEstadoEnvio $flujoEstado,
    ) {}

    /**
     * Registra un nuevo envío, calcula el flete, procesa el cobro y emite el evento inicial de seguimiento.
     *
     * @param  array<string, mixed>  $datos
     *
     * @throws ValidationException
     */
    public function registrarEnvio(array $datos, int $userId): Envio
    {
        return DB::transaction(function () use ($datos, $userId): Envio {
            $destino = $this->obtenerDestinoActivo((int) $datos['destino_id']);
            $codigoGuia = $this->generarCodigoGuia();

            $costoFlete = $this->cotizadorFlete->cotizar(
                (float) $destino->tarifa_base,
                (float) $datos['peso_kg'],
                (string) $datos['tipo_tarifa'],
            );

            $conceptoPago = sprintf(
                'Flete guía %s hacia %s - %s',
                $codigoGuia,
                $destino->departamento,
                $destino->localidad,
            );

            $resultadoPago = $this->procesadorPago->procesar(
                (string) $datos['medio_pago'],
                $costoFlete,
                $conceptoPago,
            );

            $referenciaPago = ! empty($datos['referencia_pago'])
                ? (string) $datos['referencia_pago']
                : $resultadoPago['referencia'];

            $envio = Envio::create([
                'codigo_guia' => $codigoGuia,
                'cliente_id' => (int) $datos['cliente_id'],
                'destino_id' => $destino->id,
                'user_id' => $userId,
                'destinatario_nombre' => (string) $datos['destinatario_nombre'],
                'destinatario_telefono' => (string) $datos['destinatario_telefono'],
                'destinatario_documento' => $datos['destinatario_documento'] ?? null,
                'descripcion_paquete' => (string) $datos['descripcion_paquete'],
                'peso_kg' => round((float) $datos['peso_kg'], 2),
                'tipo_tarifa' => (string) $datos['tipo_tarifa'],
                'medio_pago' => (string) $datos['medio_pago'],
                'referencia_pago' => $referenciaPago,
                'costo_flete' => $costoFlete,
                'estado' => Envio::ESTADO_REGISTRADO,
                'observaciones' => $datos['observaciones'] ?? null,
            ]);

            $ubicacionInicial = (string) ($datos['ubicacion'] ?? config('enviascz.ubicacion_inicial', 'Agencia Central Santa Cruz (2do Anillo)'));
            $comentarioInicial = (string) ($datos['comentario_inicial'] ?? 'Encomienda registrada y cobro confirmado en sistema.');

            EstadoEnvioActualizado::dispatch(
                $envio,
                null,
                Envio::ESTADO_REGISTRADO,
                $ubicacionInicial,
                $comentarioInicial,
                $userId,
            );

            return $envio->load(['cliente', 'destino', 'user', 'historialSeguimientos']);
        });
    }

    /**
     * Valida la transición de estado, actualiza el envío en transacción y emite el evento de auditoría.
     *
     * @throws ValidationException
     */
    public function cambiarEstado(
        Envio $envio,
        string $nuevoEstado,
        string $ubicacion,
        string $comentario,
        int $userId,
    ): Envio {
        $this->flujoEstado->validarTransicion($envio->estado, $nuevoEstado);

        return DB::transaction(function () use ($envio, $nuevoEstado, $ubicacion, $comentario, $userId): Envio {
            $estadoAnterior = $envio->estado;
            $envio->estado = $nuevoEstado;
            $envio->save();

            EstadoEnvioActualizado::dispatch(
                $envio,
                $estadoAnterior,
                $nuevoEstado,
                $ubicacion,
                $comentario,
                $userId,
            );

            return $envio->fresh(['cliente', 'destino', 'user', 'historialSeguimientos']);
        });
    }

    /**
     * Actualiza un envío únicamente si está en estado registrado, recalculando el flete si cambia destino, peso o tarifa.
     *
     * @param  array<string, mixed>  $datos
     *
     * @throws ValidationException
     */
    public function actualizarEnvio(Envio $envio, array $datos): Envio
    {
        if (! $this->flujoEstado->permiteModificacion($envio->estado)) {
            $this->flujoEstado->asegurarModificacionPermitida($envio->estado, 'editar');
        }

        return DB::transaction(function () use ($envio, $datos): Envio {
            $atributos = Arr::only($datos, self::CAMPOS_EDITABLES);

            $nuevoDestinoId = array_key_exists('destino_id', $atributos)
                ? (int) $atributos['destino_id']
                : (int) $envio->destino_id;

            $nuevoPesoKg = array_key_exists('peso_kg', $atributos)
                ? round((float) $atributos['peso_kg'], 2)
                : (float) $envio->peso_kg;

            $nuevaTarifa = array_key_exists('tipo_tarifa', $atributos)
                ? (string) $atributos['tipo_tarifa']
                : (string) $envio->tipo_tarifa;

            $cambioDestino = $nuevoDestinoId !== (int) $envio->destino_id;
            $cambioPeso = abs($nuevoPesoKg - (float) $envio->peso_kg) > 0.0001;
            $cambioTarifa = $nuevaTarifa !== (string) $envio->tipo_tarifa;

            if ($cambioDestino || $cambioPeso || $cambioTarifa) {
                $destino = $cambioDestino
                    ? $this->obtenerDestinoActivo($nuevoDestinoId)
                    : Destino::findOrFail($nuevoDestinoId);

                $atributos['costo_flete'] = $this->cotizadorFlete->cotizar(
                    (float) $destino->tarifa_base,
                    $nuevoPesoKg,
                    $nuevaTarifa,
                );
            }

            if (array_key_exists('peso_kg', $atributos)) {
                $atributos['peso_kg'] = $nuevoPesoKg;
            }

            $envio->fill($atributos);
            $envio->save();

            return $envio->fresh(['cliente', 'destino', 'user']);
        });
    }

    /**
     * Elimina un envío únicamente si su estado actual permite modificación.
     *
     * @throws ValidationException
     */
    public function eliminarEnvio(Envio $envio): void
    {
        if (! $this->flujoEstado->permiteModificacion($envio->estado)) {
            $this->flujoEstado->asegurarModificacionPermitida($envio->estado, 'eliminar');
        }

        DB::transaction(function () use ($envio): void {
            $envio->delete();
        });
    }

    /**
     * Obtiene el destino y valida que esté activo para recibir nuevos despachos.
     *
     * @throws ValidationException
     */
    private function obtenerDestinoActivo(int $destinoId): Destino
    {
        $destino = Destino::findOrFail($destinoId);

        if (! $destino->activo) {
            throw ValidationException::withMessages([
                'destino_id' => ['El destino seleccionado no se encuentra activo.'],
            ]);
        }

        return $destino;
    }

    /**
     * Genera el siguiente código de guía correlativo con formato ENV-YYYY-XXXX.
     */
    private function generarCodigoGuia(): string
    {
        $prefijo = sprintf(
            '%s-%s-',
            (string) config('enviascz.prefijo_guia', 'ENV'),
            now()->format('Y'),
        );

        $ultimoCodigo = Envio::query()
            ->where('codigo_guia', 'like', $prefijo . '%')
            ->lockForUpdate()
            ->orderByDesc('codigo_guia')
            ->value('codigo_guia');

        $siguiente = 1;
        if (is_string($ultimoCodigo)) {
            $siguiente = ((int) substr($ultimoCodigo, strlen($prefijo))) + 1;
        }

        return sprintf('%s%04d', $prefijo, $siguiente);
    }
}
