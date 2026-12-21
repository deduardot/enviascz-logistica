<?php

namespace App\Http\Requests;

use App\Models\Incidencia;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class ResolverIncidenciaRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'estado_resolucion' => ['required', 'string', Rule::in(Incidencia::ESTADOS_RESOLUCION)],
            'resolucion' => ['nullable', 'required_if:estado_resolucion,resuelta', 'string', 'max:1000'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'estado_resolucion.required' => 'El estado de resolución es obligatorio.',
            'estado_resolucion.in' => 'El estado de resolución debe ser abierta, en_revision o resuelta.',
            'resolucion.required_if' => 'Debe ingresar el detalle de la resolución al marcar la incidencia como resuelta.',
            'resolucion.max' => 'La resolución no puede superar los :max caracteres.',
        ];
    }
}
