<?php
/**
 * Roommate Controller
 */

class RoommateController {
    private $connection;

    public function __construct($connection) {
        $this->connection = $connection;
    }

    public function handleRequest($method, $routes) {
        try {
            $auth = requireAuth();

            if ($method === 'GET') {
                $this->getRoommateGroup($auth);
            } else {
                respondError('Invalid endpoint', 404);
            }
        } catch (Exception $e) {
            respondError('Roommate error: ' . $e->getMessage(), 500);
        }
    }

    private function getRoommateGroup($auth) {
        try {
            // Get user's dorm and room
            $query = "SELECT dorm_id, room_number FROM users WHERE id = :id";
            $stmt = $this->connection->prepare($query);
            $stmt->execute([':id' => $auth['user_id']]);

            if ($stmt->rowCount() === 0) {
                respondError('User not found', 404);
            }

            $user = $stmt->fetch(PDO::FETCH_ASSOC);

            if (!$user['dorm_id'] || !$user['room_number']) {
                respondError('User not assigned to a room', 400);
            }

            // Find roommate group
            $query = "SELECT id FROM roommate_groups WHERE dorm_id = :dorm_id AND room_number = :room_number";
            $stmt = $this->connection->prepare($query);
            $stmt->execute([
                ':dorm_id' => $user['dorm_id'],
                ':room_number' => $user['room_number']
            ]);

            if ($stmt->rowCount() === 0) {
                // Create group if not exists
                $group_id = uniqid('group_', true);
                $query = "INSERT INTO roommate_groups (id, dorm_id, room_number)
                          VALUES (:id, :dorm_id, :room_number)";
                
                $stmt = $this->connection->prepare($query);
                $stmt->execute([
                    ':id' => $group_id,
                    ':dorm_id' => $user['dorm_id'],
                    ':room_number' => $user['room_number']
                ]);
            } else {
                $group = $stmt->fetch(PDO::FETCH_ASSOC);
                $group_id = $group['id'];
            }

            // Get roommates
            $query = "SELECT u.id, u.name, u.email, u.photo_url, u.whatsapp_number 
                      FROM users u
                      WHERE u.dorm_id = :dorm_id AND u.room_number = :room_number AND u.status = 'active'";

            $stmt = $this->connection->prepare($query);
            $stmt->execute([
                ':dorm_id' => $user['dorm_id'],
                ':room_number' => $user['room_number']
            ]);

            $members = $stmt->fetchAll(PDO::FETCH_ASSOC);

            respond([
                'id' => $group_id,
                'dorm_id' => $user['dorm_id'],
                'room_number' => $user['room_number'],
                'members_count' => count($members),
                'members' => $members
            ]);
        } catch (Exception $e) {
            respondError('Error retrieving roommate group: ' . $e->getMessage(), 500);
        }
    }
}
?>