<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * Modelo de cliente remitente de encomiendas (particular, empresa o emprendimiento).
 */
class Cliente extends Model
{
    public const TIPO_PARTICULAR = 'particular';

    public const TIPO_EMPRESA = 'empresa';

    public const TIPO_EMPRENDIMIENTO = 'emprendimiento';

    /** @var list<string> */
    public const TIPOS_CLIENTE = [
        self::TIPO_PARTICULAR,
        self::TIPO_EMPRESA,
        self::TIPO_EMPRENDIMIENTO,
    ];

    /**
     * Tabla asociada al modelo.
     *
     * @var string
     */
    protected $table = 'clientes';

    /**
     * Atributos asignables de forma masiva.
     *
     * @var list<string>
     */
    protected $fillable = [
        'tipo_cliente',
        'nombre_razon_social',
        'documento_ci_nit',
        'telefono',
        'departamento',
        'direccion_referencia',
    ];

    /**
     * Conversiones estrictas de atributos.
     *
     * @var array<string, string>
     */
    protected $casts = [
        'created_at' => 'datetime',
        'updated_at' => 'datetime',
    ];

    /**
     * Envíos remitidos por este cliente.
     *
     * @return HasMany<Envio, $this>
     */
    public function envios(): HasMany
    {
        return $this->hasMany(Envio::class, 'cliente_id');
    }
}
