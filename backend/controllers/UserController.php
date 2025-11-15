<?php
/**
 * User Controller
 */

class UserController {
    private $connection;

    public function __construct($connection) {
        $this->connection = $connection;
    }

    public function handleRequest($method, $id, $routes) {
        try {
            $auth = requireAuth();

            if ($method === 'GET' && $id === 'profile') {
                $this->getProfile($auth);
            } elseif ($method === 'PUT' && $id === 'profile') {
                $this->updateProfile($auth);
            } else {
                respondError('Invalid endpoint', 404);
            }
        } catch (Exception $e) {
            respondError('User error: ' . $e->getMessage(), 500);
        }
    }

    private function getProfile($auth) {
        try {
            $query = "SELECT id, name, email, whatsapp_number, role, status, filiere, class_id, student_number, dorm_id, room_number, photo_url, created_at, updated_at
                      FROM users WHERE id = :id LIMIT 1";
            
            $stmt = $this->connection->prepare($query);
            $stmt->execute([':id' => $auth['user_id']]);

            if ($stmt->rowCount() === 0) {
                respondError('User not found', 404);
            }

            $user = $stmt->fetch(PDO::FETCH_ASSOC);
            respond($user);
        } catch (Exception $e) {
            respondError('Failed to retrieve profile: ' . $e->getMessage(), 500);
        }
    }

    private function updateProfile($auth) {
        try {
            $data = getJsonBody();

            // Build update query
            $updates = [];
            $params = [':id' => $auth['user_id']];

            if (isset($data['name']) && !empty($data['name'])) {
                $updates[] = 'name = :name';
                $params[':name'] = $data['name'];
            }

            if (isset($data['whatsapp_number'])) {
                $updates[] = 'whatsapp_number = :whatsapp';
                $params[':whatsapp'] = $data['whatsapp_number'];
            }

            if (isset($data['photo_url'])) {
                $updates[] = 'photo_url = :photo_url';
                $params[':photo_url'] = $data['photo_url'];
            }

            if (empty($updates)) {
                respondError('No fields to update', 400);
            }

            $updates[] = 'updated_at = NOW()';

            $query = "UPDATE users SET " . implode(', ', $updates) . " WHERE id = :id";
            
            $stmt = $this->connection->prepare($query);
            $result = $stmt->execute($params);

            if (!$result) {
                respondError('Failed to update profile', 500);
            }

            // Return updated user
            $this->getProfile($auth);
        } catch (Exception $e) {
            respondError('Error updating profile: ' . $e->getMessage(), 500);
        }
    }
}
?>