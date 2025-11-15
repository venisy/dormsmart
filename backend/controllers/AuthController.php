<?php
/**
 * Authentication Controller
 */

class AuthController {
    private $connection;

    public function __construct($connection) {
        $this->connection = $connection;
    }

    public function handleRequest($method, $routes) {
        $action = $routes[1] ?? '';

        if ($method === 'POST' && $action === 'login') {
            $this->login();
        } elseif ($method === 'POST' && $action === 'register') {
            $this->register();
        } elseif ($method === 'POST' && $action === 'logout') {
            $this->logout();
        } else {
            respondError('Invalid auth endpoint', 404);
        }
    }

    private function login() {
        $data = getJsonBody();

        // Validate input
        if (empty($data['email']) || empty($data['password'])) {
            respondError('Email and password are required', 400);
        }

        // Find user
        $query = "SELECT id, name, email, password, role, status, whatsapp_number, filiere, student_number, dorm_id, room_number, photo_url 
                  FROM users WHERE email = :email LIMIT 1";
        
        $stmt = $this->connection->prepare($query);
        $stmt->execute([':email' => $data['email']]);

        if ($stmt->rowCount() === 0) {
            respondError('Invalid email or password', 401);
        }

        $user = $stmt->fetch(PDO::FETCH_ASSOC);

        // Verify password
        if (!verifyPassword($data['password'], $user['password'])) {
            respondError('Invalid email or password', 401);
        }

        // Check if user is active
        if ($user['status'] !== 'active') {
            respondError('Your account is pending admin approval or has been deactivated. Please contact an administrator.', 403);
        }

        // Generate token
        $token = generateJWT($user['id'], $user['role']);

        // Remove password from response
        unset($user['password']);

        respondSuccess('Login successful', [
            'user' => $user,
            'token' => $token
        ]);
    }

    private function register() {
        $data = getJsonBody();

        // Validate input
        $required = ['name', 'email', 'password', 'filiere'];
        foreach ($required as $field) {
            if (empty($data[$field])) {
                respondError("$field is required", 400);
            }
        }

        // Check if email exists
        $query = "SELECT id FROM users WHERE email = :email";
        $stmt = $this->connection->prepare($query);
        $stmt->execute([':email' => $data['email']]);

        if ($stmt->rowCount() > 0) {
            respondError('Email already exists', 409);
        }

        // Create user
        $user_id = uniqid('user_', true);
        $hashed_password = hashPassword($data['password']);

        $query = "INSERT INTO users (id, name, email, password, whatsapp_number, role, status, filiere, photo_url)
                  VALUES (:id, :name, :email, :password, :whatsapp, :role, :status, :filiere, :photo)";

        $stmt = $this->connection->prepare($query);
        $result = $stmt->execute([
            ':id' => $user_id,
            ':name' => $data['name'],
            ':email' => $data['email'],
            ':password' => $hashed_password,
            ':whatsapp' => $data['whatsapp_number'] ?? null,
            ':role' => 'student',
            ':status' => 'pending',
            ':filiere' => $data['filiere'],
            ':photo' => null
        ]);

        if (!$result) {
            respondError('Failed to create user', 500);
        }

        // Create notification for admin
        $this->createAdminNotification($user_id, $data['name'], $data['filiere']);

        respondSuccess('Registration successful', [
            'user_id' => $user_id,
            'message' => 'Please wait for admin validation'
        ], 201);
    }

    private function logout() {
        // JWT tokens are stateless, just return success
        respondSuccess('Logout successful');
    }

    private function createAdminNotification($student_id, $student_name, $filiere) {
        try {
            // Find admin user
            $query = "SELECT id FROM users WHERE role = 'admin' LIMIT 1";
            $stmt = $this->connection->prepare($query);
            $stmt->execute();
            
            if ($stmt->rowCount() === 0) return;
            
            $admin = $stmt->fetch(PDO::FETCH_ASSOC);

            // Create notification
            $notif_id = uniqid('notif_', true);
            $query = "INSERT INTO notifications (id, user_id, type, title, message, href, is_read)
                      VALUES (:id, :user_id, :type, :title, :message, :href, :is_read)";
            
            $stmt = $this->connection->prepare($query);
            $stmt->execute([
                ':id' => $notif_id,
                ':user_id' => $admin['id'],
                ':type' => 'new_student',
                ':title' => 'Nouvelle inscription',
                ':message' => "$student_name ($filiere) attend votre validation.",
                ':href' => '/admin/validation',
                ':is_read' => 0
            ]);
        } catch (Exception $e) {
            // Silently fail - don't break registration
        }
    }
}
