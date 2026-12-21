<?php

namespace App\Providers;

use App\Models\Destino;
use App\Models\Incidencia;
use App\Policies\DestinoPolicy;
use App\Policies\IncidenciaPolicy;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        Gate::policy(Destino::class, DestinoPolicy::class);
        Gate::policy(Incidencia::class, IncidenciaPolicy::class);

        RateLimiter::for('login', function (Request $request): Limit {
            return Limit::perMinute(10)
                ->by((string) $request->ip())
                ->response(function (Request $request, array $headers) {
                    return response()->json([
                        'message' => 'Demasiados intentos de inicio de sesión. Intente nuevamente en un minuto.',
                    ], 429, $headers);
                });
        });

        RateLimiter::for('rastreo', function (Request $request): Limit {
            return Limit::perMinute(30)
                ->by((string) $request->ip())
                ->response(function (Request $request, array $headers) {
                    return response()->json([
                        'message' => 'Ha superado el límite de consultas de rastreo. Intente nuevamente en un minuto.',
                    ], 429, $headers);
                });
        });
    }
}
