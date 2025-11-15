FROM php:8.1-cli

# Install dependencies required for PDO MySQL and common dev tools
RUN apt-get update \
    && apt-get install -y --no-install-recommends \
       default-mysql-client \
       libzip-dev \
       libpng-dev \
       libonig-dev \
       libxml2-dev \
       unzip \
    && docker-php-ext-install pdo pdo_mysql \
    && apt-get clean \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /var/www/html

# Copy backend source
COPY . /var/www/html

# Expose the port used by the PHP built-in server
EXPOSE 8000

# Start the PHP built-in server using the existing router
CMD ["php", "-S", "0.0.0.0:8000", "router.php"]
