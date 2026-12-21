<?php

namespace App\Services\Tarifas;

use App\Contracts\CalculadorTarifa;
use Illuminate\Validation\ValidationException;

/**
 * Servicio cotizador de fletes interdepartamentales y provinciales.
 * Decisión arquitectónica: resuelve dinámicamente el calculador desde config('enviascz.tarifas')
 * para soportar nuevas modalidades de cobro sin condicionales encadenados (principio Abierto/Cerrado).
 */
class CotizadorFleteService
{
    /**
     * Calcula el costo total del flete redondeado a 2 decimales.
     */
    public function cotizar(float $tarifaBase, float $pesoKg, string $tipoTarifa): float
    {
        $calculador = $this->resolver($tipoTarifa);

        return round($calculador->calcular($tarifaBase, $pesoKg), 2);
    }

    /**
     * Resuelve el calculador correspondiente al tipo de tarifa indicado.
     *
     * @throws ValidationException
     */
    public function resolver(string $tipoTarifa): CalculadorTarifa
    {
        /** @var array<string, class-string<CalculadorTarifa>> $mapaTarifas */
        $mapaTarifas = config('enviascz.tarifas', []);

        if (! isset($mapaTarifas[$tipoTarifa])) {
            throw ValidationException::withMessages([
                'tipo_tarifa' => ["El tipo de tarifa '{$tipoTarifa}' no está soportado."],
            ]);
        }

        return app($mapaTarifas[$tipoTarifa]);
    }
}
