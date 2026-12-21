<?php

namespace App\Contracts;

/**
 * Contrato que representa un estado válido dentro del ciclo de vida de un envío.
 * Decisión arquitectónica: encapsula en cada estado sus transiciones válidas y permisos de edición.
 */
interface EstadoEnvio
{
    /**
     * Código interno del estado en formato snake_case.
     */
    public function codigo(): string;

    /**
     * Etiqueta legible del estado para mensajes al usuario.
     */
    public function etiqueta(): string;

    /**
     * Lista de códigos de estado permitidos como siguiente transición.
     *
     * @return list<string>
     */
    public function transicionesPermitidas(): array;

    /**
     * Indica si es válido transicionar desde este estado hacia el nuevo estado indicado.
     */
    public function puedeAvanzarA(string $nuevoEstado): bool;

    /**
     * Indica si un envío en este estado puede ser editado o eliminado.
     */
    public function permiteModificacion(): bool;
}
