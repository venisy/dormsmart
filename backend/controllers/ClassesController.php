<?php
/**
 * Classes Controller
 * Manages predefined classes/programs
 */

class ClassesController {
    private $connection;

    public function __construct($connection) {
        $this->connection = $connection;
    }

    public function handleRequest($method, $routes) {
        if ($method === 'GET' && !isset($routes[1])) {
            $this->getAllClasses();
        } elseif ($method === 'POST') {
            $auth = requireAuth();
            if ($auth['role'] !== 'admin') {
                respondError('Unauthorized: Admin access required', 403);
                return;
            }
            $this->createClass();
        } elseif ($method === 'DELETE' && isset($routes[1])) {
            $auth = requireAuth();
            if ($auth['role'] !== 'admin') {
                respondError('Unauthorized: Admin access required', 403);
                return;
            }
            $this->deleteClass($routes[1]);
        } else {
            respondError('Invalid endpoint', 404);
        }
    }

    public function getAllClasses() {
        try {
            $query = "SELECT id, code, name, description, capacity, cycle, is_active, created_at 
                      FROM classes 
                      WHERE is_active = TRUE
                      ORDER BY cycle ASC, name ASC";
            $stmt = $this->connection->prepare($query);
            $stmt->execute();
            $classes = $stmt->fetchAll(PDO::FETCH_ASSOC);

            respondSuccess('Classes retrieved successfully', $classes);
        } catch (Exception $e) {
            respondError('Failed to retrieve classes: ' . $e->getMessage(), 500);
        }
    }

    public function createClass() {
        try {
            $data = getJsonBody();

            $required = ['code', 'name', 'capacity'];
            foreach ($required as $field) {
                if (empty($data[$field])) {
                    respondError("$field is required", 400);
                    return;
                }
            }

            // Check if code already exists
            $query = "SELECT id FROM classes WHERE code = :code";
            $stmt = $this->connection->prepare($query);
            $stmt->execute([':code' => $data['code']]);

            if ($stmt->rowCount() > 0) {
                respondError('Class with this code already exists', 409);
                return;
            }

            $class_id = uniqid('class_', true);

            $query = "INSERT INTO classes (id, code, name, description, capacity, cycle) 
                      VALUES (:id, :code, :name, :description, :capacity, :cycle)";
            $stmt = $this->connection->prepare($query);

            $result = $stmt->execute([
                ':id' => $class_id,
                ':code' => $data['code'],
                ':name' => $data['name'],
                ':description' => $data['description'] ?? null,
                ':capacity' => (int)$data['capacity'],
                ':cycle' => $data['cycle'] ?? null
            ]);

            if ($result) {
                respondSuccess('Class created successfully', ['id' => $class_id], 201);
            } else {
                respondError('Failed to create class', 500);
            }
        } catch (Exception $e) {
            respondError('Error creating class: ' . $e->getMessage(), 500);
        }
    }

    public function deleteClass($class_id) {
        try {
            $query = "DELETE FROM classes WHERE id = :id";
            $stmt = $this->connection->prepare($query);
            $result = $stmt->execute([':id' => $class_id]);

            if ($result && $stmt->rowCount() > 0) {
                respondSuccess('Class deleted successfully');
            } else {
                respondError('Class not found', 404);
            }
        } catch (Exception $e) {
            respondError('Error deleting class: ' . $e->getMessage(), 500);
        }
    }
}
?>
