<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\LoginRequest;
use App\Http\Resources\UserResource;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;

class AuthController extends Controller
{
    /**
     * Autentica un usuario mediante correo y contraseña y emite un token Sanctum Bearer.
     */
    public function login(LoginRequest $request): JsonResponse
    {
        $credenciales = $request->validated();

        $usuario = User::query()
            ->where('email', $credenciales['email'])
            ->first();

        if (! $usuario || ! Hash::check($credenciales['password'], $usuario->password)) {
            return response()->json([
                'message' => 'Las credenciales proporcionadas son incorrectas.',
            ], 401);
        }

        if (! $usuario->activo) {
            return response()->json([
                'message' => 'La cuenta de usuario se encuentra inactiva.',
            ], 403);
        }

        $token = $usuario->createToken('enviascz-api')->plainTextToken;

        return response()->json([
            'token' => $token,
            'token_type' => 'Bearer',
            'user' => new UserResource($usuario),
        ]);
    }

    /**
     * Revoca el token de acceso actual del usuario autenticado.
     */
    public function logout(Request $request): JsonResponse
    {
        $request->user()?->currentAccessToken()?->delete();

        return response()->json([
            'message' => 'Sesión cerrada correctamente.',
        ]);
    }

    /**
     * Devuelve el perfil del usuario autenticado actual.
     */
    public function me(Request $request): JsonResponse
    {
        return response()->json([
            'user' => new UserResource($request->user()),
        ]);
    }
}
