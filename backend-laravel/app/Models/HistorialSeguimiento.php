<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * Registro inmutable de bitácora de seguimiento para cada transición de estado de un envío.
 * Decisión arquitectónica: se desactiva UPDATED_AT para preservar la integridad auditable del historial.
 */
class HistorialSeguimiento extends Model
{
    /**
     * Desactiva la columna updated_at para garantizar inmutabilidad de la bitácora.
     *
     * @var string|null
     */
    public const UPDATED_AT = null;

    /**
     * Tabla asociada al modelo.
     *
     * @var string
     */
    protected $table = 'historial_seguimientos';

    /**
     * Atributos asignables de forma masiva.
     *
     * @var list<string>
     */
    protected $fillable = [
        'envio_id',
        'user_id',
        'estado_anterior',
        'estado_nuevo',
        'ubicacion',
        'comentario',
        'created_at',
    ];

    /**
     * Conversiones estrictas de atributos.
     *
     * @var array<string, string>
     */
    protected $casts = [
        'envio_id' => 'integer',
        'user_id' => 'integer',
        'created_at' => 'datetime',
    ];

    /**
     * Envío al que pertenece este registro de seguimiento.
     *
     * @return BelongsTo<Envio, $this>
     */
    public function envio(): BelongsTo
    {
        return $this->belongsTo(Envio::class, 'envio_id');
    }

    /**
     * Usuario que registró el cambio de estado (puede ser nulo).
     *
     * @return BelongsTo<User, $this>
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }
}
