<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Crea la tabla de clientes remitentes de encomiendas.
     */
    public function up(): void
    {
        Schema::create('clientes', function (Blueprint $table) {
            $table->id();
            $table->string('tipo_cliente', 30)->index(); // particular | empresa | emprendimiento
            $table->string('nombre_razon_social', 150)->index();
            $table->string('documento_ci_nit', 30)->index();
            $table->string('telefono', 8)->index();
            $table->string('departamento', 60);
            $table->string('direccion_referencia', 255);
            $table->timestamps();
        });
    }

    /**
     * Revierte la migración.
     */
    public function down(): void
    {
        Schema::dropIfExists('clientes');
    }
};
