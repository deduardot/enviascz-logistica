<?php

namespace Tests\Feature;

use App\Models\Cliente;
use App\Models\Destino;
use App\Models\Envio;
use App\Models\HistorialSeguimiento;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class EnvioCicloVidaTest extends TestCase
{
    use RefreshDatabase;

    public function test_crea_envio_valido_genera_guia_y_crea_registro_inicial_en_historial(): void
    {
        // Arrange
        $operador = $this->crearOperador();
        $cliente = $this->crearCliente();
        $destino = $this->crearDestino(30.00);
        Sanctum::actingAs($operador);

        $payload = [
            'cliente_id' => $cliente->id,
            'destino_id' => $destino->id,
            'destinatario_nombre' => 'Ana Sofía Morales',
            'destinatario_telefono' => '68123456',
            'destinatario_documento' => '4512789 CB',
            'descripcion_paquete' => 'Indumentaria deportiva',
            'peso_kg' => 2.50,
            'tipo_tarifa' => Envio::TARIFA_ESTANDAR,
            'medio_pago' => Envio::PAGO_QR_BANCO,
        ];

        // Act
        $respuesta = $this->postJson('/api/envios', $payload);

        // Assert
        $respuesta
            ->assertStatus(201)
            ->assertJsonPath('data.estado', Envio::ESTADO_REGISTRADO)
            ->assertJsonPath('data.costo_flete', 36);

        $codigoGuia = (string) $respuesta->json('data.codigo_guia');
        $envioId = (int) $respuesta->json('data.id');

        $this->assertMatchesRegularExpression('/^ENV-2026-\d{4}$/', $codigoGuia);
        $this->assertDatabaseCount('historial_seguimientos', 1);
        $this->assertDatabaseHas('historial_seguimientos', [
            'envio_id' => $envioId,
            'user_id' => $operador->id,
            'estado_anterior' => null,
            'estado_nuevo' => Envio::ESTADO_REGISTRADO,
        ]);
    }

    public function test_rechaza_con_422_salto_de_estado_de_registrado_directo_a_entregado(): void
    {
        // Arrange
        $operador = $this->crearOperador();
        Sanctum::actingAs($operador);
        $envioId = $this->registrarEnvioViaApi();

        // Act
        $respuesta = $this->patchJson("/api/envios/{$envioId}/estado", [
            'estado' => Envio::ESTADO_ENTREGADO,
            'ubicacion' => 'Agencia Destino',
            'comentario' => 'Intento de entrega saltando etapas intermedias.',
        ]);

        // Assert
        $respuesta
            ->assertStatus(422)
            ->assertJsonValidationErrors(['estado']);

        $this->assertDatabaseHas('envios', [
            'id' => $envioId,
            'estado' => Envio::ESTADO_REGISTRADO,
        ]);
        $this->assertDatabaseCount('historial_seguimientos', 1);
    }

    public function test_avanza_de_registrado_a_en_almacen_y_agrega_registro_inmutable_en_historial(): void
    {
        // Arrange
        $operador = $this->crearOperador();
        Sanctum::actingAs($operador);
        $envioId = $this->registrarEnvioViaApi();

        // Act
        $respuesta = $this->patchJson("/api/envios/{$envioId}/estado", [
            'estado' => Envio::ESTADO_EN_ALMACEN,
            'ubicacion' => 'Almacén Central Santa Cruz',
            'comentario' => 'Paquete etiquetado e ingresado a almacén de despacho.',
        ]);

        // Assert
        $respuesta
            ->assertStatus(200)
            ->assertJsonPath('data.estado', Envio::ESTADO_EN_ALMACEN);

        $this->assertDatabaseCount('historial_seguimientos', 2);
        $this->assertDatabaseHas('historial_seguimientos', [
            'envio_id' => $envioId,
            'user_id' => $operador->id,
            'estado_anterior' => Envio::ESTADO_REGISTRADO,
            'estado_nuevo' => Envio::ESTADO_EN_ALMACEN,
            'ubicacion' => 'Almacén Central Santa Cruz',
            'comentario' => 'Paquete etiquetado e ingresado a almacén de despacho.',
        ]);
        $this->assertNull(HistorialSeguimiento::UPDATED_AT);
    }

    public function test_rechaza_con_422_editar_envio_que_ya_esta_en_almacen(): void
    {
        // Arrange
        $operador = $this->crearOperador();
        Sanctum::actingAs($operador);
        $envioId = $this->registrarEnvioViaApi();

        $this->patchJson("/api/envios/{$envioId}/estado", [
            'estado' => Envio::ESTADO_EN_ALMACEN,
            'ubicacion' => 'Almacén Central Santa Cruz',
            'comentario' => 'Ingreso a almacén previo a despacho.',
        ])->assertStatus(200);

        // Act
        $respuesta = $this->putJson("/api/envios/{$envioId}", [
            'destinatario_nombre' => 'Nombre Modificado Fuera de Regla',
            'peso_kg' => 5.00,
        ]);

        // Assert
        $respuesta
            ->assertStatus(422)
            ->assertJsonValidationErrors(['estado']);

        $this->assertDatabaseHas('envios', [
            'id' => $envioId,
            'destinatario_nombre' => 'Destinatario Inicial',
            'estado' => Envio::ESTADO_EN_ALMACEN,
        ]);
    }

    public function test_rechaza_con_422_eliminar_envio_que_ya_esta_en_almacen(): void
    {
        // Arrange
        $operador = $this->crearOperador();
        Sanctum::actingAs($operador);
        $envioId = $this->registrarEnvioViaApi();

        $this->patchJson("/api/envios/{$envioId}/estado", [
            'estado' => Envio::ESTADO_EN_ALMACEN,
            'ubicacion' => 'Almacén Central Santa Cruz',
            'comentario' => 'Ingreso a almacén previo a despacho.',
        ])->assertStatus(200);

        // Act
        $respuesta = $this->deleteJson("/api/envios/{$envioId}");

        // Assert
        $respuesta
            ->assertStatus(422)
            ->assertJsonValidationErrors(['estado']);

        $this->assertDatabaseHas('envios', [
            'id' => $envioId,
            'estado' => Envio::ESTADO_EN_ALMACEN,
        ]);
    }

    private function registrarEnvioViaApi(): int
    {
        $cliente = $this->crearCliente();
        $destino = $this->crearDestino(28.00);

        $respuesta = $this->postJson('/api/envios', [
            'cliente_id' => $cliente->id,
            'destino_id' => $destino->id,
            'destinatario_nombre' => 'Destinatario Inicial',
            'destinatario_telefono' => '74561234',
            'descripcion_paquete' => 'Caja sellada',
            'peso_kg' => 1.50,
            'tipo_tarifa' => Envio::TARIFA_ESTANDAR,
            'medio_pago' => Envio::PAGO_EFECTIVO,
        ]);

        $respuesta->assertStatus(201);

        return (int) $respuesta->json('data.id');
    }

    private function crearOperador(): User
    {
        return User::create([
            'name' => 'Operador Envíos',
            'email' => 'operador.envios@enviascz.bo',
            'password' => Hash::make('Operador2026!'),
            'role' => User::ROL_OPERADOR,
            'activo' => true,
        ]);
    }

    private function crearCliente(): Cliente
    {
        return Cliente::create([
            'tipo_cliente' => Cliente::TIPO_PARTICULAR,
            'nombre_razon_social' => 'Jorge Luis Rojas',
            'documento_ci_nit' => '6321458 SC',
            'telefono' => '70123456',
            'departamento' => 'Santa Cruz',
            'direccion_referencia' => 'Av. Roca y Coronado 3er Anillo',
        ]);
    }

    private function crearDestino(float $tarifaBase): Destino
    {
        return Destino::create([
            'departamento' => 'Cochabamba',
            'localidad' => 'Cercado',
            'tarifa_base' => $tarifaBase,
            'dias_estimados' => 1,
            'activo' => true,
        ]);
    }
}
