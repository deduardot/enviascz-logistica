<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Crea la bitácora inmutable de seguimiento de estados de cada envío.
     */
    public function up(): void
    {
        Schema::create('historial_seguimientos', function (Blueprint $table) {
            $table->id();
            $table->foreignId('envio_id')->index()->constrained('envios')->cascadeOnDelete();
            $table->foreignId('user_id')->nullable()->index()->constrained('users')->nullOnDelete();
            $table->string('estado_anterior', 30)->nullable();
            $table->string('estado_nuevo', 30)->index();
            $table->string('ubicacion', 150);
            $table->text('comentario');
            $table->timestamp('created_at')->useCurrent();

            $table->index(['envio_id', 'created_at'], 'historial_envio_created_at_index');
        });
    }

    /**
     * Revierte la migración.
     */
    public function down(): void
    {
        Schema::dropIfExists('historial_seguimientos');
    }
};
