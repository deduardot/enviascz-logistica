<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * Modelo principal de envío/encomienda interdepartamental o provincial.
 */
class Envio extends Model
{
    public const ESTADO_REGISTRADO = 'registrado';

    public const ESTADO_EN_ALMACEN = 'en_almacen';

    public const ESTADO_EN_TRANSITO = 'en_transito';

    public const ESTADO_EN_AGENCIA = 'en_agencia';

    public const ESTADO_ENTREGADO = 'entregado';

    public const ESTADO_DEVUELTO = 'devuelto';

    /** @var list<string> */
    public const ESTADOS = [
        self::ESTADO_REGISTRADO,
        self::ESTADO_EN_ALMACEN,
        self::ESTADO_EN_TRANSITO,
        self::ESTADO_EN_AGENCIA,
        self::ESTADO_ENTREGADO,
        self::ESTADO_DEVUELTO,
    ];

    public const TARIFA_ESTANDAR = 'estandar';

    public const TARIFA_EXPRESS = 'express';

    public const TARIFA_FRAGIL = 'fragil';

    public const TARIFA_CONTRAENTREGA = 'contraentrega';

    /** @var list<string> */
    public const TIPOS_TARIFA = [
        self::TARIFA_ESTANDAR,
        self::TARIFA_EXPRESS,
        self::TARIFA_FRAGIL,
        self::TARIFA_CONTRAENTREGA,
    ];

    public const PAGO_EFECTIVO = 'efectivo';

    public const PAGO_QR_BANCO = 'qr_banco';

    public const PAGO_BILLETERA_MOVIL = 'billetera_movil';

    /** @var list<string> */
    public const MEDIOS_PAGO = [
        self::PAGO_EFECTIVO,
        self::PAGO_QR_BANCO,
        self::PAGO_BILLETERA_MOVIL,
    ];

    /**
     * Tabla asociada al modelo.
     *
     * @var string
     */
    protected $table = 'envios';

    /**
     * Atributos asignables de forma masiva.
     *
     * @var list<string>
     */
    protected $fillable = [
        'codigo_guia',
        'cliente_id',
        'destino_id',
        'user_id',
        'destinatario_nombre',
        'destinatario_telefono',
        'destinatario_documento',
        'descripcion_paquete',
        'peso_kg',
        'tipo_tarifa',
        'medio_pago',
        'referencia_pago',
        'costo_flete',
        'estado',
        'observaciones',
    ];

    /**
     * Conversiones estrictas de atributos.
     *
     * @var array<string, string>
     */
    protected $casts = [
        'cliente_id' => 'integer',
        'destino_id' => 'integer',
        'user_id' => 'integer',
        'peso_kg' => 'decimal:2',
        'costo_flete' => 'decimal:2',
        'created_at' => 'datetime',
        'updated_at' => 'datetime',
    ];

    /**
     * Cliente remitente del envío.
     *
     * @return BelongsTo<Cliente, $this>
     */
    public function cliente(): BelongsTo
    {
        return $this->belongsTo(Cliente::class, 'cliente_id');
    }

    /**
     * Destino asignado al envío.
     *
     * @return BelongsTo<Destino, $this>
     */
    public function destino(): BelongsTo
    {
        return $this->belongsTo(Destino::class, 'destino_id');
    }

    /**
     * Usuario del sistema que registró el envío.
     *
     * @return BelongsTo<User, $this>
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }

    /**
     * Historial inmutable de cambios de estado del envío.
     *
     * @return HasMany<HistorialSeguimiento, $this>
     */
    public function historialSeguimientos(): HasMany
    {
        return $this->hasMany(HistorialSeguimiento::class, 'envio_id');
    }

    /**
     * Incidencias registradas sobre este envío.
     *
     * @return HasMany<Incidencia, $this>
     */
    public function incidencias(): HasMany
    {
        return $this->hasMany(Incidencia::class, 'envio_id');
    }
}
