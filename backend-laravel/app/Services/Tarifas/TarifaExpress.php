<?php

namespace App\Services\Tarifas;

/**
 * Cálculo de flete para la modalidad Express: (tarifa_base + recargo_peso) * 1.5.
 */
class TarifaExpress extends TarifaBase
{
    public function calcular(float $tarifaBase, float $pesoKg): float
    {
        return $this->calcularSubtotalConPeso($tarifaBase, $pesoKg) * 1.5;
    }

    public function etiqueta(): string
    {
        return 'Express';
    }
}
