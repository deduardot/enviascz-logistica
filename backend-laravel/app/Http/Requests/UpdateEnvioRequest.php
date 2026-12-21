<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateEnvioRequest extends FormRequest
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
            'cliente_id' => ['sometimes', 'required', 'integer', 'exists:clientes,id'],
            'destino_id' => ['sometimes', 'required', 'integer', 'exists:destinos,id'],
            'destinatario_nombre' => ['sometimes', 'required', 'string', 'max:150'],
            'destinatario_telefono' => ['sometimes', 'required', 'string', 'regex:/^[67]\d{7}$/'],
            'destinatario_documento' => ['nullable', 'string', 'max:30'],
            'descripcion_paquete' => ['sometimes', 'required', 'string', 'max:255'],
            'peso_kg' => ['sometimes', 'required', 'numeric', 'min:0.1', 'max:500'],
            'tipo_tarifa' => ['sometimes', 'required', 'string', Rule::in(array_keys((array) config('enviascz.tarifas', [])))],
            'medio_pago' => ['sometimes', 'required', 'string', Rule::in(array_keys((array) config('enviascz.medios_pago', [])))],
            'referencia_pago' => ['nullable', 'string', 'max:100'],
            'observaciones' => ['nullable', 'string', 'max:1000'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'cliente_id.required' => 'El cliente remitente es obligatorio.',
            'cliente_id.exists' => 'El cliente remitente seleccionado no existe.',
            'destino_id.required' => 'El destino es obligatorio.',
            'destino_id.exists' => 'El destino seleccionado no existe.',
            'destinatario_nombre.required' => 'El nombre del destinatario es obligatorio.',
            'destinatario_nombre.max' => 'El nombre del destinatario no puede superar los :max caracteres.',
            'destinatario_telefono.required' => 'El teléfono del destinatario es obligatorio.',
            'destinatario_telefono.regex' => 'El teléfono del destinatario debe tener 8 dígitos de Bolivia e iniciar con 6 o 7.',
            'destinatario_documento.max' => 'El documento del destinatario no puede superar los :max caracteres.',
            'descripcion_paquete.required' => 'La descripción del paquete es obligatoria.',
            'descripcion_paquete.max' => 'La descripción del paquete no puede superar los :max caracteres.',
            'peso_kg.required' => 'El peso del paquete es obligatorio.',
            'peso_kg.numeric' => 'El peso debe ser un valor numérico.',
            'peso_kg.min' => 'El peso mínimo permitido es de :min kg.',
            'peso_kg.max' => 'El peso máximo permitido es de :max kg.',
            'tipo_tarifa.required' => 'El tipo de tarifa es obligatorio.',
            'tipo_tarifa.in' => 'El tipo de tarifa seleccionado no es válido.',
            'medio_pago.required' => 'El medio de pago es obligatorio.',
            'medio_pago.in' => 'El medio de pago seleccionado no es válido.',
            'referencia_pago.max' => 'La referencia de pago no puede superar los :max caracteres.',
            'observaciones.max' => 'Las observaciones no pueden superar los :max caracteres.',
        ];
    }
}
