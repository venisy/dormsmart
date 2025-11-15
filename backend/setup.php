<?php
/**
 * Quick Database Initialization Script
 * Run this once to set up the database
 */

require_once __DIR__ . '/config/env.php';
require_once __DIR__ . '/config/database.php';
require_once __DIR__ . '/helpers/auth.php';

try {
    echo "DormSmart Database Initialization\n";
    echo "==================================\n\n";

    $db = new Database();
    
    // Test connection
    echo "[1/4] Testing database connection...\n";
    if (!$db->testConnection()) {
        throw new Exception("Failed to connect to database: " . $db->getLastError());
    }
    echo "✓ Connection successful\n\n";

    $connection = $db->getConnection();

    // Create database and tables
    echo "[2/4] Creating database and tables...\n";
    $schema = file_get_contents(__DIR__ . '/database/schema.sql');
    $statements = array_filter(array_map('trim', explode(';', $schema)));
    
    foreach ($statements as $statement) {
        if (!empty($statement)) {
            try {
                $connection->exec($statement);
            } catch (PDOException $e) {
                // Ignore "already exists" errors
                if (strpos($e->getMessage(), 'already exists') === false) {
                    throw $e;
                }
            }
        }
    }
    
    echo "✓ Database schema created with predefined classes\n\n";

    // Check if admin exists
    echo "[3/4] Checking for admin account...\n";
    $query = "SELECT COUNT(*) as count FROM users WHERE role = 'admin'";
    $stmt = $connection->prepare($query);
    $stmt->execute();
    $result = $stmt->fetch(PDO::FETCH_ASSOC);

    if ($result['count'] == 0) {
        // Avoid creating default admin with well-known credentials in production
        if (isset($_ENV['APP_ENV']) && $_ENV['APP_ENV'] === 'production') {
            echo "Default admin is not created automatically in production. Use `scripts/create_admin.php` to create one.\n";
            echo "Example: php scripts/create_admin.php --name=\"Admin\" --email=admin@example.com --password=secret\n";
        } else {
        echo "Creating default admin account...\n";
        $admin_id = uniqid('admin_', true);
        $password = bin2hex(random_bytes(6)); // random 12-character hex password
        $hashed = hashPassword($password);

        $query = "INSERT INTO users (id, name, email, password, role, status, filiere)
                  VALUES (:id, :name, :email, :password, :role, :status, :filiere)";
        
        $stmt = $connection->prepare($query);
        $stmt->execute([
            ':id' => $admin_id,
            ':name' => 'Administrator',
            ':email' => 'admin@dormsmart.com',
            ':password' => $hashed,
            ':role' => 'admin',
            ':status' => 'active',
            ':filiere' => 'Administration'
        ]);

        echo "✓ Default admin created\n";
        echo "  Email: admin@dormsmart.com\n";
        echo "  Password: $password\n";
        echo "(If you want to choose your password, run scripts/create_admin.php)\n";
        }
    } else {
        echo "✓ Admin account already exists\n";
    }
    echo "\n";

    // Create sample dorms
    echo "[4/4] Creating sample dorms...\n";
    $query = "SELECT COUNT(*) as count FROM dorms";
    $stmt = $connection->prepare($query);
    $stmt->execute();
    $result = $stmt->fetch(PDO::FETCH_ASSOC);

    if ($result['count'] == 0) {
        $dorms = [
            ['Résidence A', 'Bâtiment principal avec 50 chambres', 50],
            ['Résidence B', 'Bâtiment moderne avec 60 chambres', 60],
            ['Résidence C', 'Bâtiment historique avec 40 chambres', 40],
        ];

        foreach ($dorms as $dorm) {
            $dorm_id = uniqid('dorm_', true);
            // Some older schemas might not have `is_active`. Try insert and add column if missing.
            $query = "INSERT INTO dorms (id, name, description, number_of_rooms, satisfaction_rate, maintenance_score)
                      VALUES (:id, :name, :description, :rooms, :satisfaction, :maintenance)";

            try {
                $stmt = $connection->prepare($query);
                $stmt->execute([
                    ':id' => $dorm_id,
                    ':name' => $dorm[0],
                    ':description' => $dorm[1],
                    ':rooms' => $dorm[2],
                    ':satisfaction' => 85,
                    ':maintenance' => 80,
                ]);
            } catch (PDOException $e) {
                // If missing column error, try to add the column and retry insert with is_active
                if (strpos($e->getMessage(), 'Unknown column') !== false) {
                    try {
                        $connection->exec("ALTER TABLE dorms ADD COLUMN is_active BOOLEAN DEFAULT TRUE");
                        $query2 = "INSERT INTO dorms (id, name, description, number_of_rooms, satisfaction_rate, maintenance_score, is_active)
                                   VALUES (:id, :name, :description, :rooms, :satisfaction, :maintenance, :active)";
                        $stmt2 = $connection->prepare($query2);
                        $stmt2->execute([
                            ':id' => $dorm_id,
                            ':name' => $dorm[0],
                            ':description' => $dorm[1],
                            ':rooms' => $dorm[2],
                            ':satisfaction' => 85,
                            ':maintenance' => 80,
                            ':active' => 1
                        ]);
                    } catch (Exception $e2) {
                        echo "Warning: failed to insert dorm after attempting to alter table: " . $e2->getMessage() . "\n";
                    }
                } else {
                    throw $e;
                }
            }
        }
        echo "✓ Sample dorms created\n";
    } else {
        echo "✓ Dorms already exist\n";
    }
    echo "\n";

    echo "╔════════════════════════════════════╗\n";
    echo "║ ✓ Database initialized successfully ║\n";
    echo "╚════════════════════════════════════╝\n";
    echo "\nIf a default admin was created (development mode), credentials were printed above.\n";
    echo "In production, create an admin using scripts/create_admin.php with secure credentials.\n";

} catch (Exception $e) {
    echo "✗ Error: " . $e->getMessage() . "\n";
    exit(1);
}
?>
