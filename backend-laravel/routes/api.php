<?php

use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\ClienteController;
use App\Http\Controllers\Api\DestinoController;
use App\Http\Controllers\Api\EnvioController;
use App\Http\Controllers\Api\IncidenciaController;
use App\Http\Controllers\Api\RastreoPublicoController;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| Rutas públicas (con limitación de tasa por IP)
|--------------------------------------------------------------------------
*/
Route::post('/auth/login', [AuthController::class, 'login'])
    ->middleware('throttle:login');

Route::get('/rastreo/{codigoGuia}', [RastreoPublicoController::class, 'show'])
    ->middleware('throttle:rastreo');

/*
|--------------------------------------------------------------------------
| Rutas protegidas con Laravel Sanctum (Bearer Token)
|--------------------------------------------------------------------------
*/
Route::middleware('auth:sanctum')->group(function (): void {
    Route::post('/auth/logout', [AuthController::class, 'logout']);
    Route::get('/auth/me', [AuthController::class, 'me']);

    Route::get('/dashboard/resumen', [EnvioController::class, 'resumenDashboard']);

    Route::post('/envios/cotizar', [EnvioController::class, 'cotizar']);
    Route::patch('/envios/{envio}/estado', [EnvioController::class, 'cambiarEstado']);
    Route::apiResource('envios', EnvioController::class);

    Route::apiResource('clientes', ClienteController::class);
    Route::apiResource('destinos', DestinoController::class);
    Route::apiResource('incidencias', IncidenciaController::class)->only(['index', 'store', 'update']);
});
