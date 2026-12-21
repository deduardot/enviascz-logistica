<?php

namespace App\Http\Requests;

use App\Models\Cliente;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateClienteRequest extends FormRequest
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
            'tipo_cliente' => ['sometimes', 'required', 'string', Rule::in(Cliente::TIPOS_CLIENTE)],
            'nombre_razon_social' => ['sometimes', 'required', 'string', 'max:150'],
            'documento_ci_nit' => ['sometimes', 'required', 'string', 'max:30'],
            'telefono' => ['sometimes', 'required', 'string', 'regex:/^[67]\d{7}$/'],
            'departamento' => ['sometimes', 'required', 'string', 'max:60'],
            'direccion_referencia' => ['sometimes', 'required', 'string', 'max:255'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'tipo_cliente.required' => 'El tipo de cliente es obligatorio.',
            'tipo_cliente.in' => 'El tipo de cliente debe ser particular, empresa o emprendimiento.',
            'nombre_razon_social.required' => 'El nombre o razón social es obligatorio.',
            'nombre_razon_social.max' => 'El nombre o razón social no puede superar los :max caracteres.',
            'documento_ci_nit.required' => 'El número de CI o NIT es obligatorio.',
            'documento_ci_nit.max' => 'El número de CI o NIT no puede superar los :max caracteres.',
            'telefono.required' => 'El teléfono es obligatorio.',
            'telefono.regex' => 'El teléfono debe tener exactamente 8 dígitos de Bolivia e iniciar con 6 o 7.',
            'departamento.required' => 'El departamento es obligatorio.',
            'departamento.max' => 'El departamento no puede superar los :max caracteres.',
            'direccion_referencia.required' => 'La dirección de referencia es obligatoria.',
            'direccion_referencia.max' => 'La dirección de referencia no puede superar los :max caracteres.',
        ];
    }
}
