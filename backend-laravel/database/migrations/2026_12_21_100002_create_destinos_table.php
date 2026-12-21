<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Crea la tabla de destinos interdepartamentales y provinciales.
     */
    public function up(): void
    {
        Schema::create('destinos', function (Blueprint $table) {
            $table->id();
            $table->string('departamento', 60);
            $table->string('localidad', 100);
            $table->decimal('tarifa_base', 10, 2);
            $table->unsignedTinyInteger('dias_estimados');
            $table->boolean('activo')->default(true)->index();
            $table->timestamps();

            $table->unique(['departamento', 'localidad'], 'destinos_departamento_localidad_unique');
        });
    }

    /**
     * Revierte la migración.
     */
    public function down(): void
    {
        Schema::dropIfExists('destinos');
    }
};
