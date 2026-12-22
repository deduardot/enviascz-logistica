<?php

namespace Tests\Unit;

use App\Integrations\Pagos\BilleteraMovilSdk;
use App\Integrations\Pagos\QrBancoSdk;
use App\Services\Pagos\ProcesadorPagoService;
use Illuminate\Validation\ValidationException;
use Mockery\MockInterface;
use Tests\TestCase;

class ProcesadorPagoTest extends TestCase
{
    public function test_procesa_pago_en_efectivo_retornando_estructura_unificada(): void
    {
        // Arrange
        $procesador = app(ProcesadorPagoService::class);
        $montoBs = 45.50;
        $concepto = 'Flete guía ENV-2026-0001 hacia La Paz';

        // Act
        $resultado = $procesador->procesar('efectivo', $montoBs, $concepto);

        // Assert
        $this->assertSame(['exitoso', 'referencia', 'proveedor'], array_keys($resultado));
        $this->assertTrue($resultado['exitoso']);
        $this->assertStringStartsWith('EFE-', $resultado['referencia']);
        $this->assertSame('Caja Efectivo EnviaSCZ', $resultado['proveedor']);
    }

    public function test_procesa_pago_qr_banco_convirtiendo_a_centavos_sin_perdida_de_decimales(): void
    {
        // Arrange
        $montoBs = 19.99; // 19.99 * 100 puede generar 1998.9999999999998 en punto flotante
        $concepto = 'Flete guía ENV-2026-0002 hacia Cochabamba';

        $this->mock(QrBancoSdk::class, function (MockInterface $sdk) use ($concepto): void {
            $sdk->shouldReceive('cobrarCentavos')
                ->once()
                ->with(1999, $concepto)
                ->andReturn([
                    'status' => 'APPROVED',
                    'transaction_id' => 'QR-BNB-A1B2C3D4E5',
                    'amount_cents' => 1999,
                    'glosa' => $concepto,
                    'bank' => 'Banco Nacional de Bolivia QR',
                ]);
        });

        $procesador = app(ProcesadorPagoService::class);

        // Act
        $resultado = $procesador->procesar('qr_banco', $montoBs, $concepto);

        // Assert
        $this->assertSame([
            'exitoso' => true,
            'referencia' => 'QR-BNB-A1B2C3D4E5',
            'proveedor' => 'Banco Nacional de Bolivia QR',
        ], $resultado);
    }

    public function test_procesa_pago_billetera_movil_con_orden_invertido_de_parametros(): void
    {
        // Arrange
        $montoBs = 63.45;
        $concepto = 'Flete guía ENV-2026-0003 hacia Tarija';

        $this->mock(BilleteraMovilSdk::class, function (MockInterface $sdk) use ($concepto): void {
            $sdk->shouldReceive('ejecutarPago')
                ->once()
                ->with($concepto, 63.45)
                ->andReturn([
                    'ok' => true,
                    'codigo_operacion' => 'BM-9988776655',
                    'monto_bs' => 63.45,
                    'detalle' => $concepto,
                    'plataforma' => 'Billetera Móvil Bolivia',
                ]);
        });

        $procesador = app(ProcesadorPagoService::class);

        // Act
        $resultado = $procesador->procesar('billetera_movil', $montoBs, $concepto);

        // Assert
        $this->assertSame([
            'exitoso' => true,
            'referencia' => 'BM-9988776655',
            'proveedor' => 'Billetera Móvil Bolivia',
        ], $resultado);
    }

    public function test_rechaza_con_excepcion_un_medio_de_pago_no_soportado(): void
    {
        // Arrange
        $procesador = app(ProcesadorPagoService::class);

        // Assert
        $this->expectException(ValidationException::class);

        // Act
        $procesador->procesar('cheque_bancario', 50.00, 'Concepto de prueba');
    }
}
