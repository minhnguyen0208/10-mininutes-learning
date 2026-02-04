#!/bin/sh
set -e

echo "Running Laravel optimizations..."

# Ensure database exists
if [ ! -f /var/www/db_data/database.sqlite ]; then
    touch /var/www/db_data/database.sqlite
fi

# Run migrations
php artisan migrate --force

# Cache configuration
php artisan config:cache
php artisan route:cache
php artisan view:cache

# Set proper permissions
chown -R www-data:www-data /var/www/storage /var/www/bootstrap/cache /var/www/db_data

echo "Starting services..."
exec /usr/bin/supervisord -c /etc/supervisor/conf.d/supervisord.conf
