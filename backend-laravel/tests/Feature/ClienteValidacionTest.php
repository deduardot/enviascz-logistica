<?php

namespace Tests\Feature;

use App\Models\Cliente;
use App\Models\Destino;
use App\Models\Envio;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class ClienteValidacionTest extends TestCase
{
    use RefreshDatabase;

    public function test_rechaza_con_422_cliente_con_telefono_de_siete_digitos(): void
    {
        // Arrange
        Sanctum::actingAs($this->crearOperador());
        $payload = [
            'tipo_cliente' => Cliente::TIPO_PARTICULAR,
            'nombre_razon_social' => 'María Fernández',
            'documento_ci_nit' => '7894561 SC',
            'telefono' => '7123456',
            'departamento' => 'Santa Cruz',
            'direccion_referencia' => 'Barrio Equipetrol Calle 4',
        ];

        // Act
        $respuesta = $this->postJson('/api/clientes', $payload);

        // Assert
        $respuesta
            ->assertStatus(422)
            ->assertJsonValidationErrors(['telefono']);
        $this->assertDatabaseCount('clientes', 0);
    }

    public function test_rechaza_con_422_cliente_con_telefono_iniciando_en_cinco(): void
    {
        // Arrange
        Sanctum::actingAs($this->crearOperador());
        $payload = [
            'tipo_cliente' => Cliente::TIPO_EMPRENDIMIENTO,
            'nombre_razon_social' => 'Tienda Andes',
            'documento_ci_nit' => '1020304050',
            'telefono' => '51234567',
            'departamento' => 'Santa Cruz',
            'direccion_referencia' => 'Av. Cristo Redentor Km 5',
        ];

        // Act
        $respuesta = $this->postJson('/api/clientes', $payload);

        // Assert
        $respuesta
            ->assertStatus(422)
            ->assertJsonValidationErrors(['telefono']);
        $this->assertDatabaseCount('clientes', 0);
    }

    public function test_registra_cliente_valido_exitosamente(): void
    {
        // Arrange
        Sanctum::actingAs($this->crearOperador());
        $payload = [
            'tipo_cliente' => Cliente::TIPO_EMPRESA,
            'nombre_razon_social' => 'Distribuidora Oriente S.R.L.',
            'documento_ci_nit' => '3141592650',
            'telefono' => '76543210',
            'departamento' => 'Santa Cruz',
            'direccion_referencia' => 'Parque Industrial Mz. 12',
        ];

        // Act
        $respuesta = $this->postJson('/api/clientes', $payload);

        // Assert
        $respuesta
            ->assertStatus(201)
            ->assertJsonPath('data.nombre_razon_social', 'Distribuidora Oriente S.R.L.')
            ->assertJsonPath('data.telefono', '76543210');

        $this->assertDatabaseHas('clientes', [
            'documento_ci_nit' => '3141592650',
            'telefono' => '76543210',
        ]);
    }

    public function test_impide_eliminar_cliente_con_envios_asociados_devolviendo_422(): void
    {
        // Arrange
        $operador = $this->crearOperador();
        Sanctum::actingAs($operador);

        $cliente = Cliente::create([
            'tipo_cliente' => Cliente::TIPO_EMPRESA,
            'nombre_razon_social' => 'Comercial Santa Cruz',
            'documento_ci_nit' => '4567890123',
            'telefono' => '69012345',
            'departamento' => 'Santa Cruz',
            'direccion_referencia' => 'Av. Santos Dumont 3er Anillo',
        ]);
        $destino = Destino::create([
            'departamento' => 'Beni',
            'localidad' => 'Trinidad',
            'tarifa_base' => 38.00,
            'dias_estimados' => 2,
            'activo' => true,
        ]);
        Envio::create([
            'codigo_guia' => 'ENV-2026-0001',
            'cliente_id' => $cliente->id,
            'destino_id' => $destino->id,
            'user_id' => $operador->id,
            'destinatario_nombre' => 'Roberto Paz',
            'destinatario_telefono' => '72345678',
            'descripcion_paquete' => 'Documentos contables',
            'peso_kg' => 1.00,
            'tipo_tarifa' => Envio::TARIFA_ESTANDAR,
            'medio_pago' => Envio::PAGO_EFECTIVO,
            'referencia_pago' => 'EFE-CLI001',
            'costo_flete' => 38.00,
            'estado' => Envio::ESTADO_REGISTRADO,
        ]);

        // Act
        $respuesta = $this->deleteJson("/api/clientes/{$cliente->id}");

        // Assert
        $respuesta
            ->assertStatus(422)
            ->assertJsonValidationErrors(['cliente']);

        $this->assertDatabaseHas('clientes', ['id' => $cliente->id]);
    }

    private function crearOperador(): User
    {
        return User::create([
            'name' => 'Operador Clientes',
            'email' => 'operador.clientes@enviascz.bo',
            'password' => Hash::make('Operador2026!'),
            'role' => User::ROL_OPERADOR,
            'activo' => true,
        ]);
    }
}
