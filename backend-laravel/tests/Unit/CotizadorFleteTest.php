<?php

namespace Tests\Unit;

use App\Services\Tarifas\CotizadorFleteService;
use Illuminate\Validation\ValidationException;
use Tests\TestCase;

class CotizadorFleteTest extends TestCase
{
    public function test_calcula_flete_estandar_sin_recargo_cuando_peso_no_supera_un_kilogramo(): void
    {
        // Arrange
        $cotizador = app(CotizadorFleteService::class);
        $tarifaBase = 25.00;
        $pesoKg = 1.00;

        // Act
        $costo = $cotizador->cotizar($tarifaBase, $pesoKg, 'estandar');

        // Assert
        $this->assertSame(25.00, $costo);
    }

    public function test_calcula_flete_estandar_con_recargo_por_peso_superior_a_un_kilogramo(): void
    {
        // Arrange
        $cotizador = app(CotizadorFleteService::class);
        $tarifaBase = 25.00;
        $pesoKg = 3.50; // 2.5 kg adicionales * Bs. 4.00 = Bs. 10.00 -> subtotal 35.00

        // Act
        $costo = $cotizador->cotizar($tarifaBase, $pesoKg, 'estandar');

        // Assert
        $this->assertSame(35.00, $costo);
    }

    public function test_calcula_flete_express_con_recargo_de_peso_y_multiplicador(): void
    {
        // Arrange
        $cotizador = app(CotizadorFleteService::class);
        $tarifaBase = 25.00;
        $pesoKg = 3.50; // subtotal 35.00 * 1.5 = 52.50

        // Act
        $costo = $cotizador->cotizar($tarifaBase, $pesoKg, 'express');

        // Assert
        $this->assertSame(52.50, $costo);
    }

    public function test_calcula_flete_fragil_con_recargo_de_peso_y_monto_fijo(): void
    {
        // Arrange
        $cotizador = app(CotizadorFleteService::class);
        $tarifaBase = 25.00;
        $pesoKg = 3.50; // subtotal 35.00 + 15.00 = 50.00

        // Act
        $costo = $cotizador->cotizar($tarifaBase, $pesoKg, 'fragil');

        // Assert
        $this->assertSame(50.00, $costo);
    }

    public function test_calcula_flete_contraentrega_con_recargo_de_peso_y_comision(): void
    {
        // Arrange
        $cotizador = app(CotizadorFleteService::class);
        $tarifaBase = 25.00;
        $pesoKg = 3.50; // subtotal 35.00 * 1.10 = 38.50

        // Act
        $costo = $cotizador->cotizar($tarifaBase, $pesoKg, 'contraentrega');

        // Assert
        $this->assertSame(38.50, $costo);
    }

    public function test_rechaza_con_excepcion_una_modalidad_de_tarifa_inexistente(): void
    {
        // Arrange
        $cotizador = app(CotizadorFleteService::class);

        // Assert
        $this->expectException(ValidationException::class);

        // Act
        $cotizador->cotizar(25.00, 2.00, 'modalidad_inexistente');
    }
}
