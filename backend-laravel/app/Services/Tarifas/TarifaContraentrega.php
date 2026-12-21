<?php

namespace App\Services\Tarifas;

/**
 * Cálculo de flete para la modalidad Contraentrega: (tarifa_base + recargo_peso) * 1.10.
 */
class TarifaContraentrega extends TarifaBase
{
    public function calcular(float $tarifaBase, float $pesoKg): float
    {
        return $this->calcularSubtotalConPeso($tarifaBase, $pesoKg) * 1.10;
    }

    public function etiqueta(): string
    {
        return 'Contraentrega';
    }
}
