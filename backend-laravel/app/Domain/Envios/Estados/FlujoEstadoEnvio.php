<?php

namespace App\Domain\Envios\Estados;

use App\Contracts\EstadoEnvio;
use Illuminate\Validation\ValidationException;

/**
 * Coordinador del ciclo de vida y reglas de transición de estados de un envío.
 * Decisión arquitectónica: delega en cada clase de estado (resuelta desde config('enviascz.estados'))
 * las transiciones válidas y permisos de modificación para evitar condicionales dispersos.
 */
class FlujoEstadoEnvio
{
    /**
     * Resuelve el objeto de estado asociado a un código.
     *
     * @throws ValidationException
     */
    public function resolver(string $codigoEstado): EstadoEnvio
    {
        /** @var array<string, class-string<EstadoEnvio>> $mapaEstados */
        $mapaEstados = config('enviascz.estados', []);

        if (! isset($mapaEstados[$codigoEstado])) {
            throw ValidationException::withMessages([
                'estado' => ["El estado '{$codigoEstado}' no es un estado válido de envío."],
            ]);
        }

        return app($mapaEstados[$codigoEstado]);
    }

    /**
     * Valida si es legal transicionar desde el estado actual hacia el nuevo estado.
     *
     * @throws ValidationException
     */
    public function validarTransicion(string $estadoActual, string $nuevoEstado): void
    {
        $actual = $this->resolver($estadoActual);
        $destino = $this->resolver($nuevoEstado);

        if (! $actual->puedeAvanzarA($destino->codigo())) {
            throw ValidationException::withMessages([
                'estado' => [
                    "Transición de estado no permitida: no se puede cambiar de '{$actual->etiqueta()}' a '{$destino->etiqueta()}'.",
                ],
            ]);
        }
    }

    /**
     * Indica si el estado actual permite editar o eliminar el envío.
     *
     * @throws ValidationException
     */
    public function permiteModificacion(string $estadoActual): bool
    {
        return $this->resolver($estadoActual)->permiteModificacion();
    }

    /**
     * Valida que el envío se encuentre en un estado que permita modificación o eliminación.
     *
     * @throws ValidationException
     */
    public function asegurarModificacionPermitida(string $estadoActual, string $accion = 'modificar'): void
    {
        $actual = $this->resolver($estadoActual);

        if (! $actual->permiteModificacion()) {
            throw ValidationException::withMessages([
                'estado' => [
                    "No se puede {$accion} el envío porque su estado actual es '{$actual->etiqueta()}'. Solo se permiten cambios en estado 'Registrado'.",
                ],
            ]);
        }
    }
}
