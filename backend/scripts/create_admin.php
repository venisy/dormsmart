<?php
require_once __DIR__ . '/../config/env.php';
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../helpers/response.php';
require_once __DIR__ . '/../helpers/auth.php';

$name = null;
$email = null;
$password = null;

// Accept CLI args or use env values
foreach ($argv as $arg) {
    if (preg_match('/^--name=(.*)$/', $arg, $m)) {
        $name = $m[1];
    }
    if (preg_match('/^--email=(.*)$/', $arg, $m)) {
        $email = $m[1];
    }
    if (preg_match('/^--password=(.*)$/', $arg, $m)) {
        $password = $m[1];
    }
}

// fallback to env if available
$name = $name ?? ($_ENV['ADMIN_NAME'] ?? null);
$email = $email ?? ($_ENV['ADMIN_EMAIL'] ?? null);
$password = $password ?? ($_ENV['ADMIN_PASSWORD'] ?? null);

if (!$email || !$password || !$name) {
    echo "Usage: php create_admin.php --name=\"Full Name\" --email=you@example.com --password=secret\n";
    echo "Or set ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD in environment before running the script.\n";
    exit(1);
}

$db = new Database();
$conn = $db->getConnection();

// Check if user exists
$stmt = $conn->prepare('SELECT id FROM users WHERE email = :email');
$stmt->execute([':email' => $email]);
if ($stmt->rowCount() > 0) {
    echo "Admin with email $email already exists.\n";
    exit(0);
}

$id = uniqid('admin_', true);
$hash = hashPassword($password);

$query = "INSERT INTO users (id, name, email, password, role, status, filiere, photo_url) VALUES (:id, :name, :email, :password, :role, :status, :filiere, :photo)";
$stmt = $conn->prepare($query);
$res = $stmt->execute([
    ':id' => $id,
    ':name' => $name,
    ':email' => $email,
    ':password' => $hash,
    ':role' => 'admin',
    ':status' => 'active',
    ':filiere' => 'Administration',
    ':photo' => null
]);

if ($res) {
    echo "Admin created: $email (id: $id)\n";
    echo "Password: (stored securely)\n";
} else {
    echo "Failed to create admin.\n";
}

?>
