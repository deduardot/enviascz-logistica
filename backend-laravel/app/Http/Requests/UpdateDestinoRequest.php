<?php

namespace App\Http\Requests;

use App\Models\Destino;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateDestinoRequest extends FormRequest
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
        /** @var Destino|null $destino */
        $destino = $this->route('destino');
        $departamento = $this->input('departamento', $destino?->departamento);

        return [
            'departamento' => ['sometimes', 'required', 'string', 'max:60'],
            'localidad' => [
                'sometimes',
                'required',
                'string',
                'max:100',
                Rule::unique('destinos', 'localidad')
                    ->where(fn ($query) => $query->where('departamento', $departamento))
                    ->ignore($destino?->id),
            ],
            'tarifa_base' => ['sometimes', 'required', 'numeric', 'min:1', 'max:99999.99'],
            'dias_estimados' => ['sometimes', 'required', 'integer', 'min:1', 'max:30'],
            'activo' => ['sometimes', 'boolean'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'departamento.required' => 'El departamento es obligatorio.',
            'departamento.max' => 'El departamento no puede superar los :max caracteres.',
            'localidad.required' => 'La localidad es obligatoria.',
            'localidad.max' => 'La localidad no puede superar los :max caracteres.',
            'localidad.unique' => 'Ya existe otro destino registrado con ese departamento y localidad.',
            'tarifa_base.required' => 'La tarifa base es obligatoria.',
            'tarifa_base.numeric' => 'La tarifa base debe ser un valor numérico.',
            'tarifa_base.min' => 'La tarifa base debe ser al menos Bs. :min.',
            'tarifa_base.max' => 'La tarifa base no puede superar Bs. :max.',
            'dias_estimados.required' => 'Los días estimados son obligatorios.',
            'dias_estimados.integer' => 'Los días estimados deben ser un número entero.',
            'dias_estimados.min' => 'Los días estimados deben ser al menos :min.',
            'dias_estimados.max' => 'Los días estimados no pueden superar :max días.',
            'activo.boolean' => 'El campo activo debe ser verdadero o falso.',
        ];
    }
}
