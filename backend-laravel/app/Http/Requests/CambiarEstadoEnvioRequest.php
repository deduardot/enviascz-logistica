<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class CambiarEstadoEnvioRequest extends FormRequest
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
            'estado' => ['required', 'string', Rule::in(array_keys((array) config('enviascz.estados', [])))],
            'ubicacion' => ['required', 'string', 'max:150'],
            'comentario' => ['required', 'string', 'max:500'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'estado.required' => 'El nuevo estado del envío es obligatorio.',
            'estado.in' => 'El estado seleccionado no es válido.',
            'ubicacion.required' => 'La ubicación actual es obligatoria.',
            'ubicacion.max' => 'La ubicación no puede superar los :max caracteres.',
            'comentario.required' => 'El comentario de seguimiento es obligatorio.',
            'comentario.max' => 'El comentario no puede superar los :max caracteres.',
        ];
    }
}
