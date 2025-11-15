<?php
/**
 * Maintenance Controller
 */

class MaintenanceController {
    private $connection;

    public function __construct($connection) {
        $this->connection = $connection;
    }

    public function handleRequest($method, $id, $routes) {
        try {
            $auth = requireAuth();

            if ($method === 'GET') {
                $this->getRequests($auth);
            } elseif ($method === 'POST') {
                $this->createRequest($auth);
            } else {
                respondError('Invalid endpoint', 404);
            }
        } catch (Exception $e) {
            respondError('Maintenance error: ' . $e->getMessage(), 500);
        }
    }

    private function getRequests($auth) {
        try {
            $status = $_GET['status'] ?? 'all';
            $limit = $_GET['limit'] ?? 10;
            $offset = $_GET['offset'] ?? 0;

            $where = "";
            if ($status !== 'all') {
                $where = " WHERE status = '$status'";
            }

            // For students, only show their own
            if ($auth['role'] === 'student') {
                $where = ($where ? $where . " AND " : " WHERE ") . "student_id = '" . $auth['user_id'] . "'";
            }

            $countQuery = "SELECT COUNT(*) as total FROM maintenance_requests$where";
            $countStmt = $this->connection->prepare($countQuery);
            $countStmt->execute();
            $total = $countStmt->fetch(PDO::FETCH_ASSOC)['total'];

            $query = "SELECT id, student_id, dorm_name, room_number, description, status, priority, notes, created_at, updated_at
                      FROM maintenance_requests$where
                      ORDER BY created_at DESC
                      LIMIT :limit OFFSET :offset";

            $stmt = $this->connection->prepare($query);
            $stmt->bindValue(':limit', (int)$limit, PDO::PARAM_INT);
            $stmt->bindValue(':offset', (int)$offset, PDO::PARAM_INT);
            $stmt->execute();

            $requests = $stmt->fetchAll(PDO::FETCH_ASSOC);
            
            respond([
                'data' => $requests,
                'pagination' => [
                    'limit' => (int)$limit,
                    'offset' => (int)$offset,
                    'total' => (int)$total
                ]
            ]);
        } catch (Exception $e) {
            respondError('Failed to retrieve requests: ' . $e->getMessage(), 500);
        }
    }

    private function createRequest($auth) {
        try {
            $data = getJsonBody();

            $required = ['dorm_id', 'room_number', 'description'];
            foreach ($required as $field) {
                if (empty($data[$field])) {
                    respondError("$field is required", 400);
                }
            }

            // Get dorm name
            $query = "SELECT name FROM dorms WHERE id = :id";
            $stmt = $this->connection->prepare($query);
            $stmt->execute([':id' => $data['dorm_id']]);
            
            if ($stmt->rowCount() === 0) {
                respondError('Dorm not found', 404);
            }

            $dorm = $stmt->fetch(PDO::FETCH_ASSOC);

            // Create request
            $request_id = uniqid('req_', true);

            $query = "INSERT INTO maintenance_requests 
                      (id, student_id, dorm_name, room_number, description, priority)
                      VALUES (:id, :student_id, :dorm_name, :room_number, :description, :priority)";

            $stmt = $this->connection->prepare($query);
            $result = $stmt->execute([
                ':id' => $request_id,
                ':student_id' => $auth['user_id'],
                ':dorm_name' => $dorm['name'],
                ':room_number' => $data['room_number'],
                ':description' => $data['description'],
                ':priority' => $data['priority'] ?? 'medium'
            ]);

            if (!$result) {
                respondError('Failed to create request', 500);
            }

            // Create notification for admin
            $this->notifyAdmin('Nouvelle demande de maintenance', 
                              "Problème signalé à " . $dorm['name'] . ", Ch. " . $data['room_number']);

            respondSuccess('Maintenance request created successfully', ['id' => $request_id], 201);
        } catch (Exception $e) {
            respondError('Error creating request: ' . $e->getMessage(), 500);
        }
    }

    private function notifyAdmin($title, $message) {
        try {
            $query = "SELECT id FROM users WHERE role = 'admin' LIMIT 1";
            $stmt = $this->connection->prepare($query);
            $stmt->execute();
            
            if ($stmt->rowCount() === 0) return;
            
            $admin = $stmt->fetch(PDO::FETCH_ASSOC);

            $notif_id = uniqid('notif_', true);
            $query = "INSERT INTO notifications (id, user_id, type, title, message, href, is_read)
                      VALUES (:id, :user_id, :type, :title, :message, :href, :is_read)";
            
            $stmt = $this->connection->prepare($query);
            $stmt->execute([
                ':id' => $notif_id,
                ':user_id' => $admin['id'],
                ':type' => 'maintenance_request',
                ':title' => $title,
                ':message' => $message,
                ':href' => '/admin/maintenance',
                ':is_read' => 0
            ]);
        } catch (Exception $e) {
            // Silently fail - don't break maintenance request creation
            error_log('Error creating maintenance notification: ' . $e->getMessage());
        }
    }
}
?>