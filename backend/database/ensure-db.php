<?php
/**
 * Ensure Database Exists and is Properly Initialized
 * This script checks and initializes the database with all required tables
 * Run this before starting the API server
 */

require_once __DIR__ . '/../config/env.php';

$host = $_ENV['DB_HOST'] ?? 'localhost';
$port = $_ENV['DB_PORT'] ?? '3306';
$db_name = $_ENV['DB_NAME'] ?? 'dormsmart';
$user = $_ENV['DB_USER'] ?? 'root';
$password = $_ENV['DB_PASSWORD'] ?? '';

$max_retries = 5;
$retry_delay = 2;

echo "[Database] Ensuring database is ready...\n";
echo "[Database] Host: $host:$port, Database: $db_name\n";

for ($attempt = 1; $attempt <= $max_retries; $attempt++) {
    try {
        echo "[Database] Connection attempt $attempt/$max_retries...\n";
        
        // Try to connect to MySQL server without selecting database
        $pdo = new PDO(
            "mysql:host=$host;port=$port",
            $user,
            $password,
            [
                PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
                PDO::ATTR_TIMEOUT => 10
            ]
        );
        
        echo "[Database] ✓ Connected to MySQL server\n";
        
        try {
            // Create database if it doesn't exist
            $pdo->exec("CREATE DATABASE IF NOT EXISTS `$db_name` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci");
            echo "[Database] ✓ Database '$db_name' ensured to exist\n";
        } catch (PDOException $e) {
            echo "[Database] Warning: Could not create database: " . $e->getMessage() . "\n";
        }
        
        // Select the database
        try {
            $pdo->exec("USE `$db_name`");
            echo "[Database] ✓ Selected database '$db_name'\n";
        } catch (PDOException $e) {
            echo "[Database] Error: Could not select database: " . $e->getMessage() . "\n";
            throw $e;
        }
        
        // Read and execute schema
        $schema_file = __DIR__ . '/schema.sql';
        if (!file_exists($schema_file)) {
            throw new Exception("Schema file not found: $schema_file");
        }
        
        $schema = file_get_contents($schema_file);
        if (empty($schema)) {
            throw new Exception("Schema file is empty");
        }
        
        // Split by semicolon and execute each statement
        $statements = array_filter(array_map('trim', explode(';', $schema)));
        $executed = 0;
        
        foreach ($statements as $statement) {
            if (!empty($statement)) {
                try {
                    $pdo->exec($statement);
                    $executed++;
                } catch (PDOException $e) {
                    // Ignore table already exists errors
                    if (strpos($e->getMessage(), 'already exists') === false &&
                        strpos($e->getMessage(), 'Duplicate') === false) {
                        echo "[Database] Warning: " . $e->getMessage() . "\n";
                    }
                }
            }
        }
        
        echo "[Database] ✓ Executed $executed schema statements\n";
        
        // Test connection to the database
        $result = $pdo->query("SELECT 1");
        if ($result === false) {
            throw new Exception("Failed to query database");
        }
        
        echo "[Database] ✓ Database test query successful\n";
        echo "[Database] ✅ Database is ready! All checks passed.\n";
        exit(0);
        
    } catch (PDOException $e) {
        $error_msg = $e->getMessage();
        echo "[Database] ✗ Connection failed (attempt $attempt/$max_retries): " . $error_msg . "\n";
        
        if ($attempt < $max_retries) {
            echo "[Database] Retrying in {$retry_delay} seconds...\n";
            sleep($retry_delay);
        }
    } catch (Exception $e) {
        echo "[Database] ✗ Error: " . $e->getMessage() . "\n";
        
        if ($attempt < $max_retries) {
            echo "[Database] Retrying in {$retry_delay} seconds...\n";
            sleep($retry_delay);
        }
    }
}

echo "[Database] ❌ Failed to initialize database after $max_retries attempts\n";
exit(1);
?>
