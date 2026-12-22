<?php

namespace Database\Seeders;

use App\Models\Cliente;
use App\Models\Destino;
use App\Models\Envio;
use App\Models\HistorialSeguimiento;
use App\Models\Incidencia;
use App\Models\User;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Hash;

/**
 * Carga inicial idempotente de datos realistas de Bolivia para el sistema EnviaSCZ.
 */
class DatabaseSeeder extends Seeder
{
    use WithoutModelEvents;

    /**
     * Ejecuta el sembrado idempotente de la base de datos.
     */
    public function run(): void
    {
        // 1. Usuarios del sistema (admin y operador)
        $admin = User::firstOrCreate(
            ['email' => 'admin@enviascz.bo'],
            [
                'name' => 'Administrador EnviaSCZ',
                'password' => Hash::make('Admin1234!'),
                'role' => User::ROL_ADMIN,
                'activo' => true,
            ]
        );

        $operador = User::firstOrCreate(
            ['email' => 'operador@enviascz.bo'],
            [
                'name' => 'Operador Logístico Santa Cruz',
                'password' => Hash::make('Operador1234!'),
                'role' => User::ROL_OPERADOR,
                'activo' => true,
            ]
        );

        // 2. Destinos activos interdepartamentales y provinciales de Bolivia
        $destinosData = [
            ['departamento' => 'Santa Cruz', 'localidad' => 'Montero', 'tarifa_base' => 20.00, 'dias_estimados' => 1, 'activo' => true],
            ['departamento' => 'Santa Cruz', 'localidad' => 'Camiri', 'tarifa_base' => 35.00, 'dias_estimados' => 1, 'activo' => true],
            ['departamento' => 'Cochabamba', 'localidad' => 'Cercado', 'tarifa_base' => 40.00, 'dias_estimados' => 2, 'activo' => true],
            ['departamento' => 'Cochabamba', 'localidad' => 'Quillacollo', 'tarifa_base' => 42.00, 'dias_estimados' => 2, 'activo' => true],
            ['departamento' => 'La Paz', 'localidad' => 'El Alto', 'tarifa_base' => 55.00, 'dias_estimados' => 2, 'activo' => true],
            ['departamento' => 'Tarija', 'localidad' => 'Cercado', 'tarifa_base' => 50.00, 'dias_estimados' => 2, 'activo' => true],
            ['departamento' => 'Chuquisaca', 'localidad' => 'Sucre', 'tarifa_base' => 45.00, 'dias_estimados' => 2, 'activo' => true],
            ['departamento' => 'Beni', 'localidad' => 'Trinidad', 'tarifa_base' => 48.00, 'dias_estimados' => 2, 'activo' => true],
        ];

        $destinos = [];
        foreach ($destinosData as $item) {
            $clave = $item['departamento'].' - '.$item['localidad'];
            $destinos[$clave] = Destino::firstOrCreate(
                [
                    'departamento' => $item['departamento'],
                    'localidad' => $item['localidad'],
                ],
                [
                    'tarifa_base' => $item['tarifa_base'],
                    'dias_estimados' => $item['dias_estimados'],
                    'activo' => $item['activo'],
                ]
            );
        }

        // 3. Clientes remitentes variados (2 empresas, 1 emprendimiento, 1 persona natural)
        $clienteImportadora = Cliente::firstOrCreate(
            ['documento_ci_nit' => '3458912014'],
            [
                'tipo_cliente' => Cliente::TIPO_EMPRESA,
                'nombre_razon_social' => 'Importadora de Repuestos Oriente S.R.L.',
                'telefono' => '76543210',
                'departamento' => 'Santa Cruz',
                'direccion_referencia' => 'Av. Cristo Redentor 4to Anillo Nro. 4120, Zona Norte',
            ]
        );

        $clienteDistribuidora = Cliente::firstOrCreate(
            ['documento_ci_nit' => '2891456019'],
            [
                'tipo_cliente' => Cliente::TIPO_EMPRESA,
                'nombre_razon_social' => 'Distribuidora Comercial Grigotá Ltda.',
                'telefono' => '78123456',
                'departamento' => 'Santa Cruz',
                'direccion_referencia' => 'Av. Grigotá 2do Anillo Nro. 1580, frente al Mercado La Ramada',
            ]
        );

        $clienteEmprendimiento = Cliente::firstOrCreate(
            ['documento_ci_nit' => '8945123'],
            [
                'tipo_cliente' => Cliente::TIPO_EMPRENDIMIENTO,
                'nombre_razon_social' => 'Café Artesanal Samaipata',
                'telefono' => '69045678',
                'departamento' => 'Santa Cruz',
                'direccion_referencia' => 'Calle Sucre Nro. 345, Barrio Equipetrol',
            ]
        );

        $clienteParticular = Cliente::firstOrCreate(
            ['documento_ci_nit' => '7854321 SC'],
            [
                'tipo_cliente' => Cliente::TIPO_PARTICULAR,
                'nombre_razon_social' => 'María Fernanda Rojas Justiniano',
                'telefono' => '71234567',
                'departamento' => 'Santa Cruz',
                'direccion_referencia' => 'Barrio Las Palmas, Calle 5 Este Nro. 82',
            ]
        );

        $ahora = Carbon::now();

        // 4. Envío 1: estado registrado (estandar, 1.00 kg -> (20.00 + 0.00) * 1.0 = 20.00)
        $envioRegistrado = Envio::firstOrCreate(
            ['codigo_guia' => 'ENV-2026-0001'],
            [
                'cliente_id' => $clienteParticular->id,
                'destino_id' => $destinos['Santa Cruz - Montero']->id,
                'user_id' => $operador->id,
                'destinatario_nombre' => 'Carlos Alberto Vaca Diez',
                'destinatario_telefono' => '72345678',
                'destinatario_documento' => '6245189 SC',
                'descripcion_paquete' => 'Documentación académica y libros universitarios',
                'peso_kg' => 1.00,
                'tipo_tarifa' => Envio::TARIFA_ESTANDAR,
                'medio_pago' => Envio::PAGO_EFECTIVO,
                'referencia_pago' => 'CAJA-SCZ-0001',
                'costo_flete' => 20.00,
                'estado' => Envio::ESTADO_REGISTRADO,
                'observaciones' => 'Entregar únicamente al titular presentando cédula de identidad.',
            ]
        );

        HistorialSeguimiento::firstOrCreate(
            [
                'envio_id' => $envioRegistrado->id,
                'estado_anterior' => null,
                'estado_nuevo' => Envio::ESTADO_REGISTRADO,
            ],
            [
                'user_id' => $operador->id,
                'ubicacion' => 'Agencia Central Santa Cruz (2do Anillo)',
                'comentario' => 'Encomienda registrada en ventanilla y guía generada correctamente.',
                'created_at' => $ahora->copy()->subHours(2),
            ]
        );

        // 5. Envío 2: estado en_almacen (fragil, 3.50 kg -> (40.00 + 10.00) + 15.00 = 65.00)
        $envioAlmacen = Envio::firstOrCreate(
            ['codigo_guia' => 'ENV-2026-0002'],
            [
                'cliente_id' => $clienteEmprendimiento->id,
                'destino_id' => $destinos['Cochabamba - Cercado']->id,
                'user_id' => $operador->id,
                'destinatario_nombre' => 'Valeria Andrea Mendoza Torrico',
                'destinatario_telefono' => '68543210',
                'destinatario_documento' => '5312490 CB',
                'descripcion_paquete' => 'Caja con 12 frascos de vidrio de café tostado artesanal',
                'peso_kg' => 3.50,
                'tipo_tarifa' => Envio::TARIFA_FRAGIL,
                'medio_pago' => Envio::PAGO_QR_BANCO,
                'referencia_pago' => 'QR-BNB-2026122101',
                'costo_flete' => 65.00,
                'estado' => Envio::ESTADO_EN_ALMACEN,
                'observaciones' => 'Manipular con cuidado, contenido en envases de vidrio.',
            ]
        );

        HistorialSeguimiento::firstOrCreate(
            [
                'envio_id' => $envioAlmacen->id,
                'estado_anterior' => null,
                'estado_nuevo' => Envio::ESTADO_REGISTRADO,
            ],
            [
                'user_id' => $operador->id,
                'ubicacion' => 'Agencia Central Santa Cruz (2do Anillo)',
                'comentario' => 'Encomienda frágil registrada con verificación de embalaje protector.',
                'created_at' => $ahora->copy()->subHours(10),
            ]
        );

        HistorialSeguimiento::firstOrCreate(
            [
                'envio_id' => $envioAlmacen->id,
                'estado_anterior' => Envio::ESTADO_REGISTRADO,
                'estado_nuevo' => Envio::ESTADO_EN_ALMACEN,
            ],
            [
                'user_id' => $operador->id,
                'ubicacion' => 'Almacén de Despacho Santa Cruz',
                'comentario' => 'Ingresado a zona de carga frágil para consolidación hacia Cochabamba.',
                'created_at' => $ahora->copy()->subHours(5),
            ]
        );

        // 6. Envío 3: estado en_transito (express, 6.00 kg -> (55.00 + 20.00) * 1.5 = 112.50) + 1 incidencia abierta
        $envioTransito = Envio::firstOrCreate(
            ['codigo_guia' => 'ENV-2026-0003'],
            [
                'cliente_id' => $clienteImportadora->id,
                'destino_id' => $destinos['La Paz - El Alto']->id,
                'user_id' => $operador->id,
                'destinatario_nombre' => 'Jorge Luis Quispe Mamani',
                'destinatario_telefono' => '77654321',
                'destinatario_documento' => '4891203 LP',
                'descripcion_paquete' => 'Kit de embrague y filtros hidráulicos para maquinaria pesada',
                'peso_kg' => 6.00,
                'tipo_tarifa' => Envio::TARIFA_EXPRESS,
                'medio_pago' => Envio::PAGO_QR_BANCO,
                'referencia_pago' => 'QR-BCP-2026122088',
                'costo_flete' => 112.50,
                'estado' => Envio::ESTADO_EN_TRANSITO,
                'observaciones' => 'Repuesto urgente para taller mecánico en El Alto.',
            ]
        );

        HistorialSeguimiento::firstOrCreate(
            [
                'envio_id' => $envioTransito->id,
                'estado_anterior' => null,
                'estado_nuevo' => Envio::ESTADO_REGISTRADO,
            ],
            [
                'user_id' => $operador->id,
                'ubicacion' => 'Agencia Central Santa Cruz (2do Anillo)',
                'comentario' => 'Encomienda express registrada con prioridad de embarque.',
                'created_at' => $ahora->copy()->subDay()->subHours(6),
            ]
        );

        HistorialSeguimiento::firstOrCreate(
            [
                'envio_id' => $envioTransito->id,
                'estado_anterior' => Envio::ESTADO_REGISTRADO,
                'estado_nuevo' => Envio::ESTADO_EN_ALMACEN,
            ],
            [
                'user_id' => $operador->id,
                'ubicacion' => 'Almacén de Despacho Santa Cruz',
                'comentario' => 'Verificado y asignado a unidad de transporte interdepartamental #14.',
                'created_at' => $ahora->copy()->subDay()->subHours(2),
            ]
        );

        HistorialSeguimiento::firstOrCreate(
            [
                'envio_id' => $envioTransito->id,
                'estado_anterior' => Envio::ESTADO_EN_ALMACEN,
                'estado_nuevo' => Envio::ESTADO_EN_TRANSITO,
            ],
            [
                'user_id' => $operador->id,
                'ubicacion' => 'Carretera Nueva Santa Cruz - Cochabamba (Tramo Yapacaní)',
                'comentario' => 'Unidad en tránsito terrestre rumbo a la terminal logística de El Alto.',
                'created_at' => $ahora->copy()->subHours(14),
            ]
        );

        Incidencia::firstOrCreate(
            [
                'envio_id' => $envioTransito->id,
                'tipo' => Incidencia::TIPO_RETRASO,
            ],
            [
                'user_id' => $operador->id,
                'descripcion' => 'Demora estimada de 4 horas por trabajos de mantenimiento vial en el tramo Chimoré - Villa Tunari.',
                'estado_resolucion' => Incidencia::ESTADO_ABIERTA,
                'resolucion' => null,
            ]
        );

        // 7. Envío 4: estado entregado (contraentrega, 4.00 kg -> (50.00 + 12.00) * 1.10 = 68.20)
        $envioEntregado = Envio::firstOrCreate(
            ['codigo_guia' => 'ENV-2026-0004'],
            [
                'cliente_id' => $clienteDistribuidora->id,
                'destino_id' => $destinos['Tarija - Cercado']->id,
                'user_id' => $admin->id,
                'destinatario_nombre' => 'Rodrigo Esteban Arce Castellanos',
                'destinatario_telefono' => '65432109',
                'destinatario_documento' => '5021984 TJ',
                'descripcion_paquete' => 'Lote de insumos de ferretería y herramientas eléctricas',
                'peso_kg' => 4.00,
                'tipo_tarifa' => Envio::TARIFA_CONTRAENTREGA,
                'medio_pago' => Envio::PAGO_BILLETERA_MOVIL,
                'referencia_pago' => 'TIGO-2026121855',
                'costo_flete' => 68.20,
                'estado' => Envio::ESTADO_ENTREGADO,
                'observaciones' => 'Pago verificado mediante billetera móvil antes del retiro.',
            ]
        );

        HistorialSeguimiento::firstOrCreate(
            [
                'envio_id' => $envioEntregado->id,
                'estado_anterior' => null,
                'estado_nuevo' => Envio::ESTADO_REGISTRADO,
            ],
            [
                'user_id' => $admin->id,
                'ubicacion' => 'Agencia Central Santa Cruz (2do Anillo)',
                'comentario' => 'Encomienda registrada bajo modalidad contraentrega.',
                'created_at' => $ahora->copy()->subDays(3)->subHours(4),
            ]
        );

        HistorialSeguimiento::firstOrCreate(
            [
                'envio_id' => $envioEntregado->id,
                'estado_anterior' => Envio::ESTADO_REGISTRADO,
                'estado_nuevo' => Envio::ESTADO_EN_ALMACEN,
            ],
            [
                'user_id' => $operador->id,
                'ubicacion' => 'Almacén de Despacho Santa Cruz',
                'comentario' => 'Clasificada y consolidada para ruta sur hacia Tarija.',
                'created_at' => $ahora->copy()->subDays(3),
            ]
        );

        HistorialSeguimiento::firstOrCreate(
            [
                'envio_id' => $envioEntregado->id,
                'estado_anterior' => Envio::ESTADO_EN_ALMACEN,
                'estado_nuevo' => Envio::ESTADO_EN_TRANSITO,
            ],
            [
                'user_id' => $operador->id,
                'ubicacion' => 'Tramo Santa Cruz - Camiri - Villamontes',
                'comentario' => 'Unidad interdepartamental en ruta hacia agencia Tarija.',
                'created_at' => $ahora->copy()->subDays(2)->subHours(8),
            ]
        );

        HistorialSeguimiento::firstOrCreate(
            [
                'envio_id' => $envioEntregado->id,
                'estado_anterior' => Envio::ESTADO_EN_TRANSITO,
                'estado_nuevo' => Envio::ESTADO_EN_AGENCIA,
            ],
            [
                'user_id' => $operador->id,
                'ubicacion' => 'Agencia EnviaSCZ Tarija (Av. Las Américas)',
                'comentario' => 'Arribo confirmado a agencia destino; destinatario notificado por teléfono.',
                'created_at' => $ahora->copy()->subDay()->subHours(6),
            ]
        );

        HistorialSeguimiento::firstOrCreate(
            [
                'envio_id' => $envioEntregado->id,
                'estado_anterior' => Envio::ESTADO_EN_AGENCIA,
                'estado_nuevo' => Envio::ESTADO_ENTREGADO,
            ],
            [
                'user_id' => $operador->id,
                'ubicacion' => 'Agencia EnviaSCZ Tarija (Av. Las Américas)',
                'comentario' => 'Entregado conforme al destinatario previa verificación de cédula de identidad.',
                'created_at' => $ahora->copy()->subDay(),
            ]
        );
    }
}
