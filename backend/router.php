<?php
// Simple router for PHP built-in server to forward all requests to index.php
$uri = urldecode(parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH));
$file = __DIR__ . $uri;

// Serve the requested resource as-is if it exists (static files)
if ($uri !== '/' && file_exists($file)) {
    return false;
}

// Otherwise, use the main API entry point
require_once __DIR__ . '/index.php';
