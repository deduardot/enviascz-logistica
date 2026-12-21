<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;

/**
 * Modelo de usuario del sistema EnviaSCZ con soporte de autenticación Bearer (Sanctum) y roles RBAC.
 */
class User extends Authenticatable
{
    use HasApiTokens, HasFactory, Notifiable;

    public const ROL_ADMIN = 'admin';

    public const ROL_OPERADOR = 'operador';

    /** @var list<string> */
    public const ROLES = [
        self::ROL_ADMIN,
        self::ROL_OPERADOR,
    ];

    /**
     * Atributos asignables de forma masiva.
     *
     * @var list<string>
     */
    protected $fillable = [
        'name',
        'email',
        'password',
        'role',
        'activo',
    ];

    /**
     * Atributos ocultos al serializar el modelo.
     *
     * @var list<string>
     */
    protected $hidden = [
        'password',
        'remember_token',
    ];

    /**
     * Conversiones estrictas de atributos.
     *
     * @var array<string, string>
     */
    protected $casts = [
        'email_verified_at' => 'datetime',
        'password' => 'hashed',
        'activo' => 'boolean',
    ];

    /**
     * Envíos registrados por este usuario.
     *
     * @return HasMany<Envio, $this>
     */
    public function envios(): HasMany
    {
        return $this->hasMany(Envio::class, 'user_id');
    }

    /**
     * Eventos de seguimiento registrados por este usuario.
     *
     * @return HasMany<HistorialSeguimiento, $this>
     */
    public function historialSeguimientos(): HasMany
    {
        return $this->hasMany(HistorialSeguimiento::class, 'user_id');
    }

    /**
     * Incidencias reportadas por este usuario.
     *
     * @return HasMany<Incidencia, $this>
     */
    public function incidencias(): HasMany
    {
        return $this->hasMany(Incidencia::class, 'user_id');
    }

    /**
     * Indica si el usuario cuenta con rol de administrador.
     */
    public function esAdmin(): bool
    {
        return $this->role === self::ROL_ADMIN;
    }

    /**
     * Indica si el usuario cuenta con rol de operador.
     */
    public function esOperador(): bool
    {
        return $this->role === self::ROL_OPERADOR;
    }
}
