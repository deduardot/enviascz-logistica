<?php

namespace App\Http\Requests;

use App\Models\Incidencia;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreIncidenciaRequest extends FormRequest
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
            'envio_id' => ['required', 'integer', 'exists:envios,id'],
            'tipo' => ['required', 'string', Rule::in(Incidencia::TIPOS)],
            'descripcion' => ['required', 'string', 'min:5', 'max:1000'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'envio_id.required' => 'Debe indicar el envío asociado a la incidencia.',
            'envio_id.exists' => 'El envío seleccionado no existe.',
            'tipo.required' => 'El tipo de incidencia es obligatorio.',
            'tipo.in' => 'El tipo de incidencia debe ser danio, extravio, retraso o direccion_incorrecta.',
            'descripcion.required' => 'La descripción de la incidencia es obligatoria.',
            'descripcion.min' => 'La descripción debe contener al menos :min caracteres.',
            'descripcion.max' => 'La descripción no puede superar los :max caracteres.',
        ];
    }
}
