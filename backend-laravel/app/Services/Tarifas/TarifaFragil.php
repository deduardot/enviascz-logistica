<?php

namespace App\Services\Tarifas;

/**
 * Cálculo de flete para la modalidad Frágil: (tarifa_base + recargo_peso) + 15.00.
 */
class TarifaFragil extends TarifaBase
{
    private const RECARGO_MANIPULACION_FRAGIL = 15.00;

    public function calcular(float $tarifaBase, float $pesoKg): float
    {
        return $this->calcularSubtotalConPeso($tarifaBase, $pesoKg) + self::RECARGO_MANIPULACION_FRAGIL;
    }

    public function etiqueta(): string
    {
        return 'Frágil';
    }
}
