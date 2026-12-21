<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Crea la tabla de incidencias operativas asociadas a envíos.
     */
    public function up(): void
    {
        Schema::create('incidencias', function (Blueprint $table) {
            $table->id();
            $table->foreignId('envio_id')->index()->constrained('envios')->cascadeOnDelete();
            $table->foreignId('user_id')->index()->constrained('users')->restrictOnDelete();
            $table->string('tipo', 30)->index(); // danio | extravio | retraso | direccion_incorrecta
            $table->text('descripcion');
            $table->string('estado_resolucion', 30)->default('abierta')->index(); // abierta | en_revision | resuelta
            $table->text('resolucion')->nullable();
            $table->timestamps();

            $table->index(['estado_resolucion', 'created_at'], 'incidencias_estado_created_at_index');
        });
    }

    /**
     * Revierte la migración.
     */
    public function down(): void
    {
        Schema::dropIfExists('incidencias');
    }
};
