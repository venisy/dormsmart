<?php
require_once __DIR__ . '/../config/env.php';
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../helpers/auth.php';

$email = $argv[1] ?? null;
$newPassword = $argv[2] ?? null;

if (!$email || !$newPassword) {
    echo "Usage: php reset_user_password.php user@example.com newpassword\n";
    exit(1);
}

$db = new Database();
$conn = $db->getConnection();

$hash = hashPassword($newPassword);
$stmt = $conn->prepare('UPDATE users SET password = :pwd WHERE email = :email');
$res = $stmt->execute([':pwd' => $hash, ':email' => $email]);

if ($res) {
    echo "Password for $email updated\n";
} else {
    echo "Failed to update password for $email\n";
}

?>
