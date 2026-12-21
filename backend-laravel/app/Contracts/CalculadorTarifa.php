<?php

namespace App\Contracts;

/**
 * Contrato para los calculadores de tarifa de flete según la modalidad contratada.
 * Decisión arquitectónica: desacopla la fórmula de cobro de cada modalidad del servicio cotizador.
 */
interface CalculadorTarifa
{
    /**
     * Calcula el costo total del flete en bolivianos a partir de la tarifa base y el peso en kg.
     */
    public function calcular(float $tarifaBase, float $pesoKg): float;

    /**
     * Devuelve el nombre legible de la modalidad de tarifa en español.
     */
    public function etiqueta(): string;
}
