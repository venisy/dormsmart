<?php
/**
 * Database Connection Class with Connection Pooling & Retry Logic
 * Manages PDO connections with automatic reconnection, retry mechanisms, and better error handling
 */

class Database {
    private static $instance = null;
    private $connection;
    private $host;
    private $port;
    private $db_name;
    private $user;
    private $password;
    private $charset = 'utf8mb4';
    private $last_error = null;
    private $max_retries = 3;
    private $retry_delay = 1000; // milliseconds
    private $connection_timeout = 10;
    private $last_connection_attempt = 0;

    public function __construct() {
        $this->host = $_ENV['DB_HOST'] ?? 'localhost';
        $this->port = $_ENV['DB_PORT'] ?? '3306';
        $this->db_name = $_ENV['DB_NAME'] ?? 'dormsmart';
        $this->user = $_ENV['DB_USER'] ?? 'root';
        $this->password = $_ENV['DB_PASSWORD'] ?? '';
    }

    /**
     * Get singleton instance for connection pooling
     */
    public static function getInstance() {
        if (self::$instance === null) {
            self::$instance = new self();
        }
        return self::$instance;
    }

    /**
     * Test if connection is still alive
     */
    private function isConnectionAlive() {
        if ($this->connection === null) {
            return false;
        }

        try {
            $this->connection->query("SELECT 1");
            return true;
        } catch (PDOException $e) {
            $this->connection = null;
            return false;
        }
    }

    /**
     * Get or create database connection with retry logic
     */
    public function getConnection() {
        // Return existing connection if alive
        if ($this->isConnectionAlive()) {
            return $this->connection;
        }

        // Attempt connection with retries
        for ($attempt = 1; $attempt <= $this->max_retries; $attempt++) {
            try {
                $this->connection = $this->createConnection();
                $this->last_error = null;
                return $this->connection;
            } catch (PDOException $e) {
                $this->last_error = $e->getMessage();
                
                // Log each failed attempt
                error_log("Database connection attempt $attempt/$this->max_retries failed: " . $e->getMessage());
                
                // Wait before retrying (except on last attempt)
                if ($attempt < $this->max_retries) {
                    usleep($this->retry_delay * 1000);
                }
            }
        }

        // All retries failed
        error_log("Database connection failed after $this->max_retries attempts. Last error: " . $this->last_error);
        
        // Return error response only in JSON context
        if (function_exists('respondError')) {
            respondError('Database connection failed after retries: ' . $this->last_error, 503);
        } else {
            throw new Exception('Database connection failed: ' . $this->last_error);
        }

        return null;
    }

    /**
     * Create a new database connection
     */
    private function createConnection() {
        $dsn = 'mysql:host=' . $this->host . 
               ';port=' . $this->port . 
               ';dbname=' . $this->db_name . 
               ';charset=' . $this->charset;
        
        $options = [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            PDO::ATTR_EMULATE_PREPARES => false,
            PDO::ATTR_TIMEOUT => $this->connection_timeout,
            PDO::MYSQL_ATTR_INIT_COMMAND => "SET NAMES utf8mb4 COLLATE utf8mb4_unicode_ci",
            PDO::MYSQL_ATTR_USE_BUFFERED_QUERY => true,
            PDO::MYSQL_ATTR_COMPRESS => false,
        ];
        
        $connection = new PDO(
            $dsn,
            $this->user,
            $this->password,
            $options
        );

        // Set connection timeout
        $connection->setAttribute(PDO::ATTR_TIMEOUT, $this->connection_timeout);
        
        return $connection;
    }

    /**
     * Close connection
     */
    public function closeConnection() {
        $this->connection = null;
    }

    /**
     * Get last error message
     */
    public function getLastError() {
        return $this->last_error;
    }

    /**
     * Test connection
     */
    public function testConnection() {
        try {
            $conn = $this->getConnection();
            if ($conn) {
                $result = $conn->query("SELECT 1");
                return $result !== false;
            }
            return false;
        } catch (Exception $e) {
            $this->last_error = $e->getMessage();
            return false;
        }
    }

    /**
     * Get connection info
     */
    public function getConnectionInfo() {
        return [
            'host' => $this->host,
            'port' => $this->port,
            'database' => $this->db_name,
            'user' => $this->user,
            'charset' => $this->charset,
            'connected' => $this->connection !== null,
            'last_error' => $this->last_error
        ];
    }
}
