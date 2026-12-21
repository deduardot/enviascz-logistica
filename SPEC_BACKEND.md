# Especificación Técnica — Backend EnviaSCZ (Laravel API)

## Propósito
Sistema web general de gestión de encomiendas y rastreo interdepartamental/provincial en Bolivia (para empresas, comercios y personas naturales).

## Reglas de Ingeniería Obligatorias
1. Nomenclatura orientada al dominio: NO usar palabras como "Strategy", "Adapter", "State", "Factory" u "Observer" en nombres de carpetas, archivos ni clases. Solo incluir una breve nota PHPDoc interna indicando la decisión arquitectónica donde aplique.
2. Seguridad: Autenticación Bearer con Laravel Sanctum, RBAC estricto (`admin`, `operador`) mediante Policies/Middleware, validaciones en `FormRequests` con mensajes en español (HTTP 422), CORS restringido a `api/*`, Rate Limiting en `/api/auth/login` y `/api/rastreo/{codigo_guia}`, protección contra Mass Assignment.
3. WPO Backend: Evitar consultas N+1 usando `with()`, aplicar `paginate(10)` en listados e índices SQL en columnas de búsqueda (`codigo_guia`, `estado`, `telefono`, `documento_ci_nit`).
4. Base de datos: Compatible con MySQL (local Laragon), PostgreSQL (producción Render) y SQLite `:memory:` (PHPUnit). Usar tipos estándar de migraciones Laravel (`string` en lugar de `enum` nativo de MySQL para compatibilidad total entre motores).
5. Idioma: Mensajes de API, validaciones y comentarios en español; nombres de tablas/columnas en español `snake_case`.

## Esquema de Base de Datos (6 tablas)
1. `users`: `id`, `name`, `email` (unique), `password`, `role` (`admin`|`operador`, default `operador`), `activo` (boolean, default true), timestamps.
2. `clientes` (remitentes): `id`, `tipo_cliente` (`particular`|`empresa`|`emprendimiento`), `nombre_razon_social`, `documento_ci_nit` (index), `telefono` (string 8, index), `departamento`, `direccion_referencia`, timestamps.
3. `destinos`: `id`, `departamento`, `localidad`, `tarifa_base` (decimal 10,2), `dias_estimados` (unsignedTinyInteger), `activo` (boolean, default true), timestamps. Índice único compuesto (`departamento`, `localidad`).
4. `envios`: `id`, `codigo_guia` (string 20, unique), `cliente_id` (FK), `destino_id` (FK), `user_id` (FK), `destinatario_nombre`, `destinatario_telefono` (string 8), `destinatario_documento` (nullable), `descripcion_paquete`, `peso_kg` (decimal 8,2), `tipo_tarifa` (`estandar`|`express`|`fragil`|`contraentrega`), `medio_pago` (`efectivo`|`qr_banco`|`billetera_movil`), `referencia_pago`, `costo_flete` (decimal 10,2), `estado` (index, default `registrado`), `observaciones` (nullable), timestamps.
5. `historial_seguimientos`: `id`, `envio_id` (FK cascade), `user_id` (FK nullable), `estado_anterior` (nullable), `estado_nuevo`, `ubicacion`, `comentario`, `created_at` (timestamp). Sin `updated_at` (bitácora inmutable).
6. `incidencias`: `id`, `envio_id` (FK), `user_id` (FK), `tipo` (`danio`|`extravio`|`retraso`|`direccion_incorrecta`), `descripcion`, `estado_resolucion` (`abierta`|`en_revision`|`resuelta`, default `abierta`), `resolucion` (nullable), timestamps.

## Reglas de Negocio
- Teléfonos de Bolivia: exactamente 8 dígitos numéricos iniciando con `6` o `7` (`/^[67]\d{7}$/`).
- Formato `codigo_guia`: `ENV-2026-XXXX` (secuencial rellenado a 4 dígitos).
- Fórmulas de flete (peso adicional: cada Kg por encima de 1 Kg suma Bs. 4.00 al subtotal base):
  - `estandar`: `(tarifa_base + recargo_peso) * 1.0`
  - `express`: `(tarifa_base + recargo_peso) * 1.5`
  - `fragil`: `(tarifa_base + recargo_peso) + 15.00`
  - `contraentrega`: `(tarifa_base + recargo_peso) * 1.10`
- Transiciones válidas de estado:
  - `registrado` -> [`en_almacen`, `devuelto`] (único estado que permite editar o eliminar el envío)
  - `en_almacen` -> [`en_transito`, `devuelto`]
  - `en_transito` -> [`en_agencia`, `devuelto`]
  - `en_agencia` -> [`entregado`, `devuelto`]
  - `entregado` -> []
  - `devuelto` -> []
- Permisos RBAC:
  - `admin`: acceso total (incluye CRUD de `destinos` y resolución de `incidencias`).
  - `operador`: consulta `destinos` activos, CRUD de `clientes`, registro/consulta/edición(en `registrado`)/avance de estado de `envios` y reporte de `incidencias` (NO puede crear/editar/borrar `destinos` ni cerrar `incidencias`).
  - Público (sin token): `GET /api/rastreo/{codigo_guia}` devuelve datos seguros del envío y su `historial_seguimientos` (sin exponer `documento_ci_nit`, `user_id` ni teléfonos completos).