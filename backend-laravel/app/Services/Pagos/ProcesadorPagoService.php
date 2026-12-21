<?php

namespace App\Services\Pagos;

use App\Contracts\PasarelaPago;
use Illuminate\Validation\ValidationException;

/**
 * Servicio coordinador de cobros de envíos.
 * Decisión arquitectónica: resuelve la pasarela desde config('enviascz.medios_pago')
 * para incorporar nuevos medios de pago sin modificar la lógica central.
 */
class ProcesadorPagoService
{
    /**
     * Ejecuta el cobro con el medio de pago seleccionado y valida que haya sido exitoso.
     *
     * @return array{exitoso: bool, referencia: string, proveedor: string}
     *
     * @throws ValidationException
     */
    public function procesar(string $medioPago, float $montoBs, string $concepto): array
    {
        $pasarela = $this->resolver($medioPago);
        $resultado = $pasarela->cobrar($montoBs, $concepto);

        if (! ($resultado['exitoso'] ?? false)) {
            throw ValidationException::withMessages([
                'medio_pago' => ['No se pudo confirmar el pago con el medio seleccionado.'],
            ]);
        }

        return $resultado;
    }

    /**
     * Resuelve la implementación de pasarela registrada para el medio de pago indicado.
     *
     * @throws ValidationException
     */
    public function resolver(string $medioPago): PasarelaPago
    {
        /** @var array<string, class-string<PasarelaPago>> $mapaMedios */
        $mapaMedios = config('enviascz.medios_pago', []);

        if (! isset($mapaMedios[$medioPago])) {
            throw ValidationException::withMessages([
                'medio_pago' => ["El medio de pago '{$medioPago}' no está soportado."],
            ]);
        }

        return app($mapaMedios[$medioPago]);
    }
}
