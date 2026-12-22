<?php

namespace Tests\Feature;

use App\Models\Cliente;
use App\Models\Destino;
use App\Models\Envio;
use App\Models\Incidencia;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class AuthRbacTest extends TestCase
{
    use RefreshDatabase;

    public function test_login_exitoso_emite_token_sanctum_valido(): void
    {
        // Arrange
        $usuario = User::create([
            'name' => 'Administrador EnviaSCZ',
            'email' => 'admin@enviascz.bo',
            'password' => Hash::make('ClaveSegura2026!'),
            'role' => User::ROL_ADMIN,
            'activo' => true,
        ]);

        // Act
        $respuestaLogin = $this->postJson('/api/auth/login', [
            'email' => $usuario->email,
            'password' => 'ClaveSegura2026!',
        ]);

        $token = (string) $respuestaLogin->json('token');
        $respuestaPerfil = $this->withToken($token)->getJson('/api/auth/me');

        // Assert
        $respuestaLogin
            ->assertStatus(200)
            ->assertJsonStructure([
                'token',
                'token_type',
                'user' => ['id', 'name', 'email', 'role', 'activo'],
            ])
            ->assertJsonPath('token_type', 'Bearer')
            ->assertJsonPath('user.email', 'admin@enviascz.bo');

        $this->assertNotEmpty($token);

        $respuestaPerfil
            ->assertStatus(200)
            ->assertJsonPath('user.id', $usuario->id)
            ->assertJsonPath('user.role', User::ROL_ADMIN);
    }

    public function test_rechaza_acceso_a_envios_sin_token_con_401(): void
    {
        // Arrange
        // Solicitud sin cabecera Authorization ni usuario autenticado.

        // Act
        $respuesta = $this->getJson('/api/envios');

        // Assert
        $respuesta->assertStatus(401);
    }

    public function test_operador_recibe_403_al_intentar_crear_un_destino(): void
    {
        // Arrange
        $operador = $this->crearOperador();
        Sanctum::actingAs($operador);

        $datosDestino = [
            'departamento' => 'Cochabamba',
            'localidad' => 'Quillacollo',
            'tarifa_base' => 30.00,
            'dias_estimados' => 2,
            'activo' => true,
        ];

        // Act
        $respuesta = $this->postJson('/api/destinos', $datosDestino);

        // Assert
        $respuesta->assertStatus(403);
        $this->assertDatabaseCount('destinos', 0);
    }

    public function test_operador_recibe_403_al_intentar_eliminar_un_destino(): void
    {
        // Arrange
        $operador = $this->crearOperador();
        $destino = Destino::create([
            'departamento' => 'La Paz',
            'localidad' => 'El Alto',
            'tarifa_base' => 35.00,
            'dias_estimados' => 2,
            'activo' => true,
        ]);
        Sanctum::actingAs($operador);

        // Act
        $respuesta = $this->deleteJson("/api/destinos/{$destino->id}");

        // Assert
        $respuesta->assertStatus(403);
        $this->assertDatabaseHas('destinos', ['id' => $destino->id]);
    }

    public function test_operador_recibe_403_al_intentar_resolver_una_incidencia(): void
    {
        // Arrange
        $operador = $this->crearOperador();
        $cliente = Cliente::create([
            'tipo_cliente' => Cliente::TIPO_PARTICULAR,
            'nombre_razon_social' => 'Carlos Mendoza',
            'documento_ci_nit' => '6543210 SC',
            'telefono' => '71234567',
            'departamento' => 'Santa Cruz',
            'direccion_referencia' => 'Av. Banzer 4to Anillo',
        ]);
        $destino = Destino::create([
            'departamento' => 'Tarija',
            'localidad' => 'Cercado',
            'tarifa_base' => 40.00,
            'dias_estimados' => 2,
            'activo' => true,
        ]);
        $envio = Envio::create([
            'codigo_guia' => 'ENV-2026-0001',
            'cliente_id' => $cliente->id,
            'destino_id' => $destino->id,
            'user_id' => $operador->id,
            'destinatario_nombre' => 'Lucía Vargas',
            'destinatario_telefono' => '68765432',
            'descripcion_paquete' => 'Caja de repuestos',
            'peso_kg' => 2.00,
            'tipo_tarifa' => Envio::TARIFA_ESTANDAR,
            'medio_pago' => Envio::PAGO_EFECTIVO,
            'referencia_pago' => 'EFE-TEST0001',
            'costo_flete' => 44.00,
            'estado' => Envio::ESTADO_EN_TRANSITO,
        ]);
        $incidencia = Incidencia::create([
            'envio_id' => $envio->id,
            'user_id' => $operador->id,
            'tipo' => Incidencia::TIPO_RETRASO,
            'descripcion' => 'Demora por mantenimiento en carretera.',
            'estado_resolucion' => Incidencia::ESTADO_ABIERTA,
        ]);

        Sanctum::actingAs($operador);

        // Act
        $respuesta = $this->putJson("/api/incidencias/{$incidencia->id}", [
            'estado_resolucion' => Incidencia::ESTADO_RESUELTA,
            'resolucion' => 'Intento de cierre sin permisos de administrador.',
        ]);

        // Assert
        $respuesta->assertStatus(403);
        $this->assertDatabaseHas('incidencias', [
            'id' => $incidencia->id,
            'estado_resolucion' => Incidencia::ESTADO_ABIERTA,
        ]);
    }

    public function test_configuracion_expiracion_token_sanctum_es_480_minutos(): void
    {
        // Arrange / Act
        $expiracion = config('sanctum.expiration');

        // Assert
        $this->assertSame(480, $expiracion);
    }

    private function crearOperador(): User
    {
        return User::create([
            'name' => 'Operador Ventanilla',
            'email' => 'operador@enviascz.bo',
            'password' => Hash::make('Operador2026!'),
            'role' => User::ROL_OPERADOR,
            'activo' => true,
        ]);
    }
}
