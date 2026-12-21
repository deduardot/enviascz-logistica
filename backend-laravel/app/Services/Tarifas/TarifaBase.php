<?php

namespace App\Services\Tarifas;

use App\Contracts\CalculadorTarifa;

/**
 * Clase base abstracta para el cálculo común del subtotal por peso adicional.
 * Regla de negocio: cada kilogramo por encima de 1 kg suma Bs. 4.00 al subtotal base.
 */
abstract class TarifaBase implements CalculadorTarifa
{
    /**
     * Calcula el subtotal combinando la tarifa base del destino con el recargo por peso excedente.
     */
    protected function calcularSubtotalConPeso(float $tarifaBase, float $pesoKg): float
    {
        $pesoIncluido = (float) config('enviascz.peso_incluido_kg', 1.0);
        $recargoPorKg = (float) config('enviascz.recargo_por_kg_adicional', 4.0);
        $pesoExcedente = max(0.0, $pesoKg - $pesoIncluido);

        return $tarifaBase + ($pesoExcedente * $recargoPorKg);
    }
}
