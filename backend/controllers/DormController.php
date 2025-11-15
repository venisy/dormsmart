<?php
/**
 * Dorm Controller
 */

class DormController {
    private $connection;

    public function __construct($connection) {
        $this->connection = $connection;
    }

    public function handleRequest($method, $id) {
        try {
            if ($method === 'GET' && !$id) {
                $this->getAllDorms();
            } elseif ($method === 'GET' && $id) {
                $this->getDormById($id);
            } else {
                respondError('Invalid endpoint', 404);
            }
        } catch (Exception $e) {
            respondError('Dorm error: ' . $e->getMessage(), 500);
        }
    }

    private function getAllDorms() {
        try {
            $query = "SELECT id, name, description, number_of_rooms, satisfaction_rate, maintenance_score, image_url, created_at
                      FROM dorms
                      WHERE is_active = TRUE
                      ORDER BY name ASC";

            $stmt = $this->connection->prepare($query);
            $stmt->execute();

            $dorms = $stmt->fetchAll(PDO::FETCH_ASSOC);
            respond([
                'data' => $dorms,
                'count' => count($dorms)
            ]);
        } catch (Exception $e) {
            respondError('Failed to retrieve dorms: ' . $e->getMessage(), 500);
        }
    }

    private function getDormById($id) {
        try {
            $query = "SELECT id, name, description, number_of_rooms, satisfaction_rate, maintenance_score, image_url, created_at
                      FROM dorms WHERE id = :id AND is_active = TRUE LIMIT 1";

            $stmt = $this->connection->prepare($query);
            $stmt->execute([':id' => $id]);

            if ($stmt->rowCount() === 0) {
                respondError('Dorm not found', 404);
            }

            $dorm = $stmt->fetch(PDO::FETCH_ASSOC);
            
            // Get room availability
            $roomQuery = "SELECT room_number FROM roommate_groups WHERE dorm_id = :dorm_id";
            $roomStmt = $this->connection->prepare($roomQuery);
            $roomStmt->execute([':dorm_id' => $id]);
            $occupiedRooms = $roomStmt->fetchAll(PDO::FETCH_ASSOC);
            
            $dorm['occupied_rooms'] = array_column($occupiedRooms, 'room_number');
            $dorm['available_rooms'] = $dorm['number_of_rooms'] - count($occupiedRooms);
            
            respond($dorm);
        } catch (Exception $e) {
            respondError('Failed to retrieve dorm: ' . $e->getMessage(), 500);
        }
    }
}
?>