# Nota: composer.json y laravel/framework v13 requieren PHP ^8.3 (php:8.2-apache fallaría en composer install).
FROM php:8.3-apache

WORKDIR /var/www/html

# Instalar dependencias del sistema y extensiones PHP requeridas por Laravel + MySQL/PostgreSQL
RUN apt-get update \
    && apt-get install -y --no-install-recommends \
        git \
        unzip \
        zip \
        libpq-dev \
        libzip-dev \
        libonig-dev \
        libxml2-dev \
    && docker-php-ext-install -j$(nproc) \
        pdo_mysql \
        pdo_pgsql \
        mbstring \
        xml \
        bcmath \
        zip \
    && rm -rf /var/lib/apt/lists/*

# Habilitar mod_rewrite y apuntar DocumentRoot de Apache a /var/www/html/public
RUN a2enmod rewrite \
    && sed -ri -e 's!DocumentRoot /var/www/html!DocumentRoot /var/www/html/public!g' /etc/apache2/sites-available/000-default.conf \
    && printf '<Directory /var/www/html/public>\n    Options -Indexes +FollowSymLinks\n    AllowOverride All\n    Require all granted\n</Directory>\nServerName localhost\n' > /etc/apache2/conf-available/laravel.conf \
    && a2enconf laravel

# Instalar Composer desde la imagen oficial
COPY --from=composer:2 /usr/bin/composer /usr/bin/composer

# Instalar dependencias PHP de producción aprovechando la caché de capas
COPY composer.json composer.lock ./
RUN composer install --no-dev --optimize-autoloader --no-interaction --prefer-dist --no-scripts

# Copiar el código de la aplicación
COPY . .

# Completar autoload/package discovery, garantizar LF en entrypoint y permisos de escritura
RUN mkdir -p storage/framework/cache storage/framework/sessions storage/framework/views storage/logs bootstrap/cache \
    && composer dump-autoload --no-dev --optimize --no-interaction \
    && sed -i 's/\r$//' /var/www/html/docker/start.sh \
    && chmod +x /var/www/html/docker/start.sh \
    && chown -R www-data:www-data /var/www/html/storage /var/www/html/bootstrap/cache

EXPOSE 8000

ENTRYPOINT ["/var/www/html/docker/start.sh"]
