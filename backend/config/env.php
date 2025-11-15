<?php
/**
 * Environment Configuration Loader
 * This file loads .env file safely with better error handling
 */

// Define base path
if (!defined('BASE_PATH')) {
    define('BASE_PATH', dirname(dirname(__FILE__)));
}

// Check if .env file exists
$env_file = BASE_PATH . '/.env';
$env_example = BASE_PATH . '/.env.example';
if (!file_exists($env_file)) {
    // If .env is missing, write a sample `.env.example` with placeholder values
    // to avoid accidentally committing secrets. Users should copy `.env.example`
    // to `.env` and configure the real credentials.
    $default_env = <<<ENV
# Database Configuration
DB_HOST=localhost
DB_PORT=3306
DB_NAME=dormsmart
DB_USER=dorm_user
DB_PASSWORD=""

# JWT Configuration
# Replace with a secure random string in production
JWT_SECRET=""
JWT_EXPIRATION=86400

# API Configuration
APP_ENV=development
APP_URL=http://localhost
API_PORT=8000
CORS_ORIGIN=http://localhost:9002
ENV;

    if (!file_exists($env_example)) {
        file_put_contents($env_example, $default_env);
    }

    // Stop early if .env is missing so user knows to create it; this avoids
    // silently using insecure defaults in production.
    if (!file_exists($env_file)) {
        // Do not attempt to create `.env` automatically with secrets.
        return;
    }
}

// Parse .env file
$lines = file($env_file, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES);
foreach ($lines as $line) {
    // Skip comments
    if (strpos(trim($line), '#') === 0) {
        continue;
    }
    
    // Skip empty lines
    if (empty(trim($line))) {
        continue;
    }
    
    // Parse key=value
    if (strpos($line, '=') !== false) {
        list($key, $value) = explode('=', $line, 2);
        $key = trim($key);
        $value = trim($value);
        
        // Remove quotes if present
        if ((substr($value, 0, 1) === '"' && substr($value, -1) === '"') ||
            (substr($value, 0, 1) === "'" && substr($value, -1) === "'")) {
            $value = substr($value, 1, -1);
        }
        
        $_ENV[$key] = $value;
        putenv("$key=$value");
    }
}

// Ensure all required env vars are set with defaults
$required_vars = [
    'DB_HOST' => 'localhost',
    'DB_PORT' => '3306',
    'DB_NAME' => 'dormsmart',
    'DB_USER' => 'dorm_user',
    'DB_PASSWORD' => '',
    'JWT_SECRET' => '',
    'JWT_EXPIRATION' => '86400',
    'APP_ENV' => 'development',
    'APP_URL' => 'http://localhost',
    'API_PORT' => '8000',
    'CORS_ORIGIN' => 'http://localhost:9002'
];

foreach ($required_vars as $key => $default) {
    if (!isset($_ENV[$key])) {
        $_ENV[$key] = $default;
    }
}
