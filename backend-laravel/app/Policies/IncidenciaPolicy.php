<?php

namespace App\Policies;

use App\Models\Incidencia;
use App\Models\User;

/**
 * Política de autorización RBAC para el recurso Incidencia.
 * Administradores y operadores pueden listar y reportar; solo administradores pueden resolver o actualizar.
 */
class IncidenciaPolicy
{
    public function viewAny(User $user): bool
    {
        return $user->activo;
    }

    public function view(User $user, Incidencia $incidencia): bool
    {
        return $user->activo;
    }

    public function create(User $user): bool
    {
        return $user->activo;
    }

    public function update(User $user, Incidencia $incidencia): bool
    {
        return $user->activo && $user->esAdmin();
    }
}
