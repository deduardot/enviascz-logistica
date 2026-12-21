<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * Modelo de destino interdepartamental o provincial con tarifa base y días estimados.
 */
class Destino extends Model
{
    /**
     * Tabla asociada al modelo.
     *
     * @var string
     */
    protected $table = 'destinos';

    /**
     * Atributos asignables de forma masiva.
     *
     * @var list<string>
     */
    protected $fillable = [
        'departamento',
        'localidad',
        'tarifa_base',
        'dias_estimados',
        'activo',
    ];

    /**
     * Conversiones estrictas de atributos.
     *
     * @var array<string, string>
     */
    protected $casts = [
        'tarifa_base' => 'decimal:2',
        'dias_estimados' => 'integer',
        'activo' => 'boolean',
        'created_at' => 'datetime',
        'updated_at' => 'datetime',
    ];

    /**
     * Envíos despachados hacia este destino.
     *
     * @return HasMany<Envio, $this>
     */
    public function envios(): HasMany
    {
        return $this->hasMany(Envio::class, 'destino_id');
    }
}
