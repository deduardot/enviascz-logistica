<?php

use App\Domain\Envios\Estados\Devuelto;
use App\Domain\Envios\Estados\EnAgencia;
use App\Domain\Envios\Estados\EnAlmacen;
use App\Domain\Envios\Estados\EnTransito;
use App\Domain\Envios\Estados\Entregado;
use App\Domain\Envios\Estados\Registrado;
use App\Services\Pagos\BilleteraMovilPago;
use App\Services\Pagos\PagoEfectivo;
use App\Services\Pagos\QrBancoPago;
use App\Services\Tarifas\TarifaContraentrega;
use App\Services\Tarifas\TarifaEstandar;
use App\Services\Tarifas\TarifaExpress;
use App\Services\Tarifas\TarifaFragil;

return [
    /*
    |--------------------------------------------------------------------------
    | Configuración operativa de EnviaSCZ
    |--------------------------------------------------------------------------
    | Decisión arquitectónica: los mapas de clases permiten incorporar nuevas
    | tarifas, pasarelas de pago o estados de envío sin modificar los servicios
    | principales (principio Abierto/Cerrado).
    */

    'prefijo_guia' => 'ENV',

    'ubicacion_inicial' => 'Agencia Central Santa Cruz (2do Anillo)',

    'peso_incluido_kg' => 1.0,

    'recargo_por_kg_adicional' => 4.0,

    'tarifas' => [
        'estandar' => TarifaEstandar::class,
        'express' => TarifaExpress::class,
        'fragil' => TarifaFragil::class,
        'contraentrega' => TarifaContraentrega::class,
    ],

    'medios_pago' => [
        'efectivo' => PagoEfectivo::class,
        'qr_banco' => QrBancoPago::class,
        'billetera_movil' => BilleteraMovilPago::class,
    ],

    'estados' => [
        'registrado' => Registrado::class,
        'en_almacen' => EnAlmacen::class,
        'en_transito' => EnTransito::class,
        'en_agencia' => EnAgencia::class,
        'entregado' => Entregado::class,
        'devuelto' => Devuelto::class,
    ],
];
