<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Crea la tabla principal de envíos y encomiendas.
     */
    public function up(): void
    {
        Schema::create('envios', function (Blueprint $table) {
            $table->id();
            $table->string('codigo_guia', 20)->unique();
            $table->foreignId('cliente_id')->index()->constrained('clientes')->restrictOnDelete();
            $table->foreignId('destino_id')->index()->constrained('destinos')->restrictOnDelete();
            $table->foreignId('user_id')->index()->constrained('users')->restrictOnDelete();
            $table->string('destinatario_nombre', 150);
            $table->string('destinatario_telefono', 8)->index();
            $table->string('destinatario_documento', 30)->nullable();
            $table->string('descripcion_paquete', 255);
            $table->decimal('peso_kg', 8, 2);
            $table->string('tipo_tarifa', 30); // estandar | express | fragil | contraentrega
            $table->string('medio_pago', 30); // efectivo | qr_banco | billetera_movil
            $table->string('referencia_pago', 100)->nullable();
            $table->decimal('costo_flete', 10, 2);
            $table->string('estado', 30)->default('registrado')->index();
            $table->text('observaciones')->nullable();
            $table->timestamps();

            $table->index(['estado', 'created_at'], 'envios_estado_created_at_index');
        });
    }

    /**
     * Revierte la migración.
     */
    public function down(): void
    {
        Schema::dropIfExists('envios');
    }
};
