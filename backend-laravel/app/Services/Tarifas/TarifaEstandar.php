<?php

namespace App\Services\Tarifas;

/**
 * Cálculo de flete para la modalidad Estándar: (tarifa_base + recargo_peso) * 1.0.
 */
class TarifaEstandar extends TarifaBase
{
    public function calcular(float $tarifaBase, float $pesoKg): float
    {
        return $this->calcularSubtotalConPeso($tarifaBase, $pesoKg) * 1.0;
    }

    public function etiqueta(): string
    {
        return 'Estándar';
    }
}
