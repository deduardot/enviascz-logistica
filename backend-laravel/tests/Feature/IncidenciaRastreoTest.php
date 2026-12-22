<?php

namespace Tests\Feature;

use App\Models\Cliente;
use App\Models\Destino;
use App\Models\Envio;
use App\Models\Incidencia;
use App\Models\User;
use App\Services\EnvioService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class IncidenciaRastreoTest extends TestCase
{
    use RefreshDatabase;

    public function test_operador_reporta_incidencia_y_administrador_la_resuelve(): void
    {
        // Arrange
        $operador = User::create([
            'name' => 'Operador Incidencias',
            'email' => 'operador.incidencias@enviascz.bo',
            'password' => Hash::make('Operador2026!'),
            'role' => User::ROL_OPERADOR,
            'activo' => true,
        ]);
        $administrador = User::create([
            'name' => 'Admin Incidencias',
            'email' => 'admin.incidencias@enviascz.bo',
            'password' => Hash::make('Admin2026!'),
            'role' => User::ROL_ADMIN,
            'activo' => true,
        ]);

        $envio = $this->crearEnvioConHistorial($operador);

        // Act (reporte por operador)
        Sanctum::actingAs($operador);
        $respuestaCreacion = $this->postJson('/api/incidencias', [
            'envio_id' => $envio->id,
            'tipo' => Incidencia::TIPO_RETRASO,
            'descripcion' => 'Retraso por cierre temporal en ruta interdepartamental.',
        ]);

        $incidenciaId = (int) $respuestaCreacion->json('data.id');

        // Act (resolución por administrador)
        Sanctum::actingAs($administrador);
        $respuestaResolucion = $this->putJson("/api/incidencias/{$incidenciaId}", [
            'estado_resolucion' => Incidencia::ESTADO_RESUELTA,
            'resolucion' => 'Se reasignó la encomienda al siguiente bus expreso y se notificó al destinatario.',
        ]);

        // Assert
        $respuestaCreacion
            ->assertStatus(201)
            ->assertJsonPath('data.envio_id', $envio->id)
            ->assertJsonPath('data.estado_resolucion', Incidencia::ESTADO_ABIERTA);

        $respuestaResolucion
            ->assertStatus(200)
            ->assertJsonPath('data.estado_resolucion', Incidencia::ESTADO_RESUELTA)
            ->assertJsonPath(
                'data.resolucion',
                'Se reasignó la encomienda al siguiente bus expreso y se notificó al destinatario.',
            );

        $this->assertDatabaseHas('incidencias', [
            'id' => $incidenciaId,
            'estado_resolucion' => Incidencia::ESTADO_RESUELTA,
        ]);
    }

    public function test_rastreo_publico_sin_autenticacion_devuelve_historial_y_oculta_datos_sensibles(): void
    {
        // Arrange
        $operador = User::create([
            'name' => 'Operador Rastreo',
            'email' => 'operador.rastreo@enviascz.bo',
            'password' => Hash::make('Operador2026!'),
            'role' => User::ROL_OPERADOR,
            'activo' => true,
        ]);
        $envio = $this->crearEnvioConHistorial($operador);

        // Act
        $respuesta = $this->getJson("/api/rastreo/{$envio->codigo_guia}");

        // Assert
        $respuesta
            ->assertStatus(200)
            ->assertJsonPath('data.codigo_guia', $envio->codigo_guia)
            ->assertJsonPath('data.estado', Envio::ESTADO_REGISTRADO)
            ->assertJsonCount(1, 'data.historial_seguimientos')
            ->assertJsonMissingPath('data.documento_ci_nit')
            ->assertJsonMissingPath('data.destinatario_documento')
            ->assertJsonMissingPath('data.user_id')
            ->assertJsonMissingPath('data.telefono')
            ->assertJsonMissingPath('data.destinatario_telefono');

        $contenidoJson = (string) $respuesta->getContent();
        $this->assertStringNotContainsString('documento_ci_nit', $contenidoJson);
        $this->assertStringNotContainsString('user_id', $contenidoJson);
        $this->assertStringNotContainsString('8945123 SC', $contenidoJson);
        $this->assertStringNotContainsString('5544332 LP', $contenidoJson);
        $this->assertStringNotContainsString('76543210', $contenidoJson);
        $this->assertStringNotContainsString('69876543', $contenidoJson);
    }

    public function test_rastreo_publico_devuelve_404_cuando_la_guia_no_existe(): void
    {
        // Arrange
        $codigoInexistente = 'ENV-2026-9999';

        // Act
        $respuesta = $this->getJson("/api/rastreo/{$codigoInexistente}");

        // Assert
        $respuesta
            ->assertStatus(404)
            ->assertJsonStructure(['message']);
    }

    private function crearEnvioConHistorial(User $operador): Envio
    {
        $cliente = Cliente::create([
            'tipo_cliente' => Cliente::TIPO_EMPRESA,
            'nombre_razon_social' => 'Importadora Norte S.R.L.',
            'documento_ci_nit' => '8945123 SC',
            'telefono' => '76543210',
            'departamento' => 'Santa Cruz',
            'direccion_referencia' => 'Av. Grigotá 2do Anillo',
        ]);
        $destino = Destino::create([
            'departamento' => 'La Paz',
            'localidad' => 'Centro',
            'tarifa_base' => 35.00,
            'dias_estimados' => 2,
            'activo' => true,
        ]);

        return app(EnvioService::class)->registrarEnvio([
            'cliente_id' => $cliente->id,
            'destino_id' => $destino->id,
            'destinatario_nombre' => 'Gabriela Quispe',
            'destinatario_telefono' => '69876543',
            'destinatario_documento' => '5544332 LP',
            'descripcion_paquete' => 'Equipos electrónicos',
            'peso_kg' => 2.00,
            'tipo_tarifa' => Envio::TARIFA_FRAGIL,
            'medio_pago' => Envio::PAGO_BILLETERA_MOVIL,
        ], (int) $operador->id);
    }
}
