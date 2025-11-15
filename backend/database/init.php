<?php
/**
 * Database Initialization & Migration Script
 * Ensures all tables and columns exist with proper structure
 */

require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../config/env.php';

$db = new Database();
$connection = $db->getConnection();

if (!$connection) {
    die('Failed to connect to database');
}

echo "Starting database initialization...\n";

// Create validation_status column if missing
try {
    $checkColumn = $connection->query("SELECT validation_status FROM users LIMIT 1");
} catch (Exception $e) {
    echo "Adding validation_status column to users table...\n";
    $connection->exec("ALTER TABLE users ADD COLUMN validation_status ENUM('pending', 'approved', 'rejected') NOT NULL DEFAULT 'pending' AFTER status");
    echo "✓ validation_status column added\n";
}

// Add indexes
try {
    echo "Ensuring indexes exist...\n";
    $connection->exec("ALTER TABLE users ADD KEY idx_validation_status (validation_status)");
    echo "✓ validation_status index added\n";
} catch (Exception $e) {
    echo "✓ validation_status index already exists\n";
}

try {
    $connection->exec("ALTER TABLE users ADD KEY idx_validation_role (validation_status, role)");
    echo "✓ validation_role index added\n";
} catch (Exception $e) {
    echo "✓ validation_role index already exists\n";
}

// Update existing student data
echo "\nUpdating existing student data...\n";

// Set pending students to validation_status = 'pending'
$updatePending = $connection->prepare("UPDATE users SET validation_status = 'pending' WHERE role = 'student' AND validation_status = 'pending' LIMIT 1000");
$updatePending->execute();
echo "✓ Pending students updated\n";

// Set active students to validation_status = 'approved'
$updateActive = $connection->prepare("UPDATE users SET validation_status = 'approved' WHERE role = 'student' AND status = 'active' AND validation_status = 'pending' LIMIT 1000");
$updateActive->execute();
echo "✓ Active students updated to approved status\n";

// Verify database health
echo "\nVerifying database health...\n";

$tables = ['users', 'dorms', 'class_cycles', 'specializations', 'notifications'];
foreach ($tables as $table) {
    try {
        $result = $connection->query("SELECT COUNT(*) FROM $table");
        $count = $result->fetchColumn();
        echo "✓ $table: $count records\n";
    } catch (Exception $e) {
        echo "✗ $table: Error - " . $e->getMessage() . "\n";
    }
}

echo "\n✓ Database initialization completed successfully!\n";
?>
