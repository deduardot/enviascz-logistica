<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * Modelo de incidencia operativa reportada sobre un envío.
 */
class Incidencia extends Model
{
    public const TIPO_DANIO = 'danio';

    public const TIPO_EXTRAVIO = 'extravio';

    public const TIPO_RETRASO = 'retraso';

    public const TIPO_DIRECCION_INCORRECTA = 'direccion_incorrecta';

    /** @var list<string> */
    public const TIPOS = [
        self::TIPO_DANIO,
        self::TIPO_EXTRAVIO,
        self::TIPO_RETRASO,
        self::TIPO_DIRECCION_INCORRECTA,
    ];

    public const ESTADO_ABIERTA = 'abierta';

    public const ESTADO_EN_REVISION = 'en_revision';

    public const ESTADO_RESUELTA = 'resuelta';

    /** @var list<string> */
    public const ESTADOS_RESOLUCION = [
        self::ESTADO_ABIERTA,
        self::ESTADO_EN_REVISION,
        self::ESTADO_RESUELTA,
    ];

    /**
     * Tabla asociada al modelo.
     *
     * @var string
     */
    protected $table = 'incidencias';

    /**
     * Atributos asignables de forma masiva.
     *
     * @var list<string>
     */
    protected $fillable = [
        'envio_id',
        'user_id',
        'tipo',
        'descripcion',
        'estado_resolucion',
        'resolucion',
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
        'updated_at' => 'datetime',
    ];

    /**
     * Envío afectado por esta incidencia.
     *
     * @return BelongsTo<Envio, $this>
     */
    public function envio(): BelongsTo
    {
        return $this->belongsTo(Envio::class, 'envio_id');
    }

    /**
     * Usuario que reportó esta incidencia.
     *
     * @return BelongsTo<User, $this>
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }
}
