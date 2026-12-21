<?php

namespace App\Policies;

use App\Models\Destino;
use App\Models\User;

/**
 * Política de autorización RBAC para el recurso Destino.
 * Administradores tienen control total; operadores solo pueden consultar destinos.
 */
class DestinoPolicy
{
    public function viewAny(User $user): bool
    {
        return $user->activo;
    }

    public function view(User $user, Destino $destino): bool
    {
        return $user->activo && ($user->esAdmin() || $destino->activo);
    }

    public function create(User $user): bool
    {
        return $user->activo && $user->esAdmin();
    }

    public function update(User $user, Destino $destino): bool
    {
        return $user->activo && $user->esAdmin();
    }

    public function delete(User $user, Destino $destino): bool
    {
        return $user->activo && $user->esAdmin();
    }
}
