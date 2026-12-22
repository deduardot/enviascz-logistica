#!/usr/bin/env bash
set -euo pipefail

PORT="${PORT:-8000}"

# Configurar Apache para escuchar en el puerto inyectado por Render (por defecto 8000)
sed -i "s/^Listen .*/Listen ${PORT}/" /etc/apache2/ports.conf
sed -i -E "s/<VirtualHost \*:[0-9]+>/<VirtualHost *:${PORT}>/" /etc/apache2/sites-available/000-default.conf

# Asegurar estructura y permisos de escritura de Laravel
mkdir -p /var/www/html/storage/framework/cache \
         /var/www/html/storage/framework/sessions \
         /var/www/html/storage/framework/views \
         /var/www/html/storage/logs \
         /var/www/html/bootstrap/cache
chown -R www-data:www-data /var/www/html/storage /var/www/html/bootstrap/cache || true

# Limpiar caché previa, ejecutar migraciones y sembrado idempotente opcional
php artisan config:clear
php artisan migrate --force

if [ "${ENVIA_AUTO_SEED:-false}" = "true" ]; then
    php artisan db:seed --force
fi

# Cachear configuración y rutas para producción
php artisan config:cache
php artisan route:cache

exec apache2-foreground
