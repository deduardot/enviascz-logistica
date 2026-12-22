<?php

namespace Tests\Unit;

use App\Domain\Envios\Estados\FlujoEstadoEnvio;
use App\Models\Envio;
use Illuminate\Validation\ValidationException;
use Tests\TestCase;

class FlujoEstadoEnvioTest extends TestCase
{
    public function test_permite_todas_las_transiciones_legales_del_flujo_de_envio(): void
    {
        // Arrange
        $flujo = app(FlujoEstadoEnvio::class);
        $transicionesLegales = [
            [Envio::ESTADO_REGISTRADO, Envio::ESTADO_EN_ALMACEN],
            [Envio::ESTADO_REGISTRADO, Envio::ESTADO_DEVUELTO],
            [Envio::ESTADO_EN_ALMACEN, Envio::ESTADO_EN_TRANSITO],
            [Envio::ESTADO_EN_ALMACEN, Envio::ESTADO_DEVUELTO],
            [Envio::ESTADO_EN_TRANSITO, Envio::ESTADO_EN_AGENCIA],
            [Envio::ESTADO_EN_TRANSITO, Envio::ESTADO_DEVUELTO],
            [Envio::ESTADO_EN_AGENCIA, Envio::ESTADO_ENTREGADO],
            [Envio::ESTADO_EN_AGENCIA, Envio::ESTADO_DEVUELTO],
        ];

        // Act
        $resultados = [];
        foreach ($transicionesLegales as [$estadoActual, $estadoDestino]) {
            $flujo->validarTransicion($estadoActual, $estadoDestino);
            $resultados["{$estadoActual}->{$estadoDestino}"] = $flujo->resolver($estadoActual)->puedeAvanzarA($estadoDestino);
        }

        // Assert
        foreach ($resultados as $transicion => $permitida) {
            $this->assertTrue($permitida, "La transición '{$transicion}' debería estar permitida.");
        }
    }

    public function test_bloquea_salto_ilegal_de_registrado_directo_a_entregado(): void
    {
        // Arrange
        $flujo = app(FlujoEstadoEnvio::class);

        // Assert
        $this->expectException(ValidationException::class);

        // Act
        $flujo->validarTransicion(Envio::ESTADO_REGISTRADO, Envio::ESTADO_ENTREGADO);
    }

    public function test_bloquea_transiciones_desde_estados_terminales(): void
    {
        // Arrange
        $flujo = app(FlujoEstadoEnvio::class);

        // Act
        $estadoEntregado = $flujo->resolver(Envio::ESTADO_ENTREGADO);
        $estadoDevuelto = $flujo->resolver(Envio::ESTADO_DEVUELTO);

        // Assert
        $this->assertSame([], $estadoEntregado->transicionesPermitidas());
        $this->assertSame([], $estadoDevuelto->transicionesPermitidas());
        $this->assertFalse($estadoEntregado->puedeAvanzarA(Envio::ESTADO_DEVUELTO));
        $this->assertFalse($estadoDevuelto->puedeAvanzarA(Envio::ESTADO_REGISTRADO));
    }

    public function test_permite_modificacion_unicamente_en_estado_registrado(): void
    {
        // Arrange
        $flujo = app(FlujoEstadoEnvio::class);
        $estadosBloqueados = [
            Envio::ESTADO_EN_ALMACEN,
            Envio::ESTADO_EN_TRANSITO,
            Envio::ESTADO_EN_AGENCIA,
            Envio::ESTADO_ENTREGADO,
            Envio::ESTADO_DEVUELTO,
        ];

        // Act
        $permiteEnRegistrado = $flujo->permiteModificacion(Envio::ESTADO_REGISTRADO);

        // Assert
        $this->assertTrue($permiteEnRegistrado);

        foreach ($estadosBloqueados as $estado) {
            $this->assertFalse(
                $flujo->permiteModificacion($estado),
                "El estado '{$estado}' no debe permitir modificación ni eliminación.",
            );
        }
    }
}
