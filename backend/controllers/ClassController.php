<?php
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../helpers/response.php';
require_once __DIR__ . '/../helpers/auth.php';

class ClassController {
    private $connection;

    public function __construct($connection = null) {
        if ($connection === null) {
            $db = new Database();
            $this->connection = $db->getConnection();
        } else {
            $this->connection = $connection;
        }
    }

    public function getAllCycles() {
        try {
            $query = "SELECT id, name, description, created_at, updated_at FROM class_cycles ORDER BY created_at DESC";
            $stmt = $this->connection->prepare($query);
            $stmt->execute();

            $cycles = $stmt->fetchAll(PDO::FETCH_ASSOC);

            respondSuccess('Cycles retrieved successfully', $cycles);
        } catch (Exception $e) {
            respondError('Failed to retrieve cycles: ' . $e->getMessage(), 500);
        }
    }

    public function getSpecializationsByCycle($cycle_id) {
        try {
            // Validate cycle exists
            $checkQuery = "SELECT id FROM class_cycles WHERE id = :cycle_id";
            $checkStmt = $this->connection->prepare($checkQuery);
            $checkStmt->execute([':cycle_id' => $cycle_id]);

            if ($checkStmt->rowCount() === 0) {
                respondError('Cycle not found', 404);
                return;
            }

            $query = "SELECT id, cycle_id, name, years, created_at, updated_at FROM specializations WHERE cycle_id = :cycle_id ORDER BY name ASC";
            $stmt = $this->connection->prepare($query);
            $stmt->execute([':cycle_id' => $cycle_id]);

            $specializations = $stmt->fetchAll(PDO::FETCH_ASSOC);

            respondSuccess('Specializations retrieved successfully', $specializations);
        } catch (Exception $e) {
            respondError('Failed to retrieve specializations: ' . $e->getMessage(), 500);
        }
    }

    public function createCycle() {
        try {
            // Require admin authentication
            $auth = requireAuth();
            if ($auth['role'] !== 'admin') {
                respondError('Unauthorized: Admin access required', 403);
                return;
            }

            $data = getJsonBody();

            if (empty($data['name'])) {
                respondError('Cycle name is required', 400);
                return;
            }

            // Check if cycle already exists
            $checkQuery = "SELECT id FROM class_cycles WHERE name = :name";
            $checkStmt = $this->connection->prepare($checkQuery);
            $checkStmt->execute([':name' => $data['name']]);
            
            if ($checkStmt->rowCount() > 0) {
                respondError('Cycle with this name already exists', 409);
                return;
            }

            // Generate UUID for better compatibility
            $cycle_id = sprintf(
                '%04x%04x-%04x-%04x-%04x-%04x%04x%04x',
                mt_rand(0, 0xffff), mt_rand(0, 0xffff),
                mt_rand(0, 0xffff),
                mt_rand(0, 0x0fff) | 0x4000,
                mt_rand(0, 0x3fff) | 0x8000,
                mt_rand(0, 0xffff), mt_rand(0, 0xffff), mt_rand(0, 0xffff)
            );

            $query = "INSERT INTO class_cycles (id, name, description, is_active) VALUES (:id, :name, :description, :is_active)";
            $stmt = $this->connection->prepare($query);
            
            $result = $stmt->execute([
                ':id' => $cycle_id,
                ':name' => $data['name'],
                ':description' => $data['description'] ?? null,
                ':is_active' => 1
            ]);

            if ($result) {
                respondSuccess('Cycle created successfully', ['id' => $cycle_id], 201);
            } else {
                respondError('Failed to create cycle', 500);
            }
        } catch (Exception $e) {
            respondError('Error creating cycle: ' . $e->getMessage(), 500);
        }
    }

    public function createSpecialization() {
        try {
            // Require admin authentication
            $auth = requireAuth();
            if ($auth['role'] !== 'admin') {
                respondError('Unauthorized: Admin access required', 403);
                return;
            }

            $data = getJsonBody();

            if (empty($data['cycle_id']) || empty($data['name']) || !isset($data['years'])) {
                respondError('cycle_id, name, and years are required', 400);
                return;
            }

            // Validate cycle exists
            $checkQuery = "SELECT id FROM class_cycles WHERE id = :cycle_id";
            $checkStmt = $this->connection->prepare($checkQuery);
            $checkStmt->execute([':cycle_id' => $data['cycle_id']]);

            if ($checkStmt->rowCount() === 0) {
                respondError('Cycle not found', 404);
                return;
            }

            // Check for duplicate specialization in same cycle
            $dupQuery = "SELECT id FROM specializations WHERE cycle_id = :cycle_id AND name = :name";
            $dupStmt = $this->connection->prepare($dupQuery);
            $dupStmt->execute([':cycle_id' => $data['cycle_id'], ':name' => $data['name']]);
            
            if ($dupStmt->rowCount() > 0) {
                respondError('Specialization with this name already exists in this cycle', 409);
                return;
            }

            // Generate UUID
            $spec_id = sprintf(
                '%04x%04x-%04x-%04x-%04x-%04x%04x%04x',
                mt_rand(0, 0xffff), mt_rand(0, 0xffff),
                mt_rand(0, 0xffff),
                mt_rand(0, 0x0fff) | 0x4000,
                mt_rand(0, 0x3fff) | 0x8000,
                mt_rand(0, 0xffff), mt_rand(0, 0xffff), mt_rand(0, 0xffff)
            );

            $query = "INSERT INTO specializations (id, cycle_id, name, years, is_active) VALUES (:id, :cycle_id, :name, :years, :is_active)";
            $stmt = $this->connection->prepare($query);

            $result = $stmt->execute([
                ':id' => $spec_id,
                ':cycle_id' => $data['cycle_id'],
                ':name' => $data['name'],
                ':years' => (int)$data['years'],
                ':is_active' => 1
            ]);

            if ($result) {
                respondSuccess('Specialization created successfully', ['id' => $spec_id], 201);
            } else {
                respondError('Failed to create specialization', 500);
            }
        } catch (Exception $e) {
            respondError('Error creating specialization: ' . $e->getMessage(), 500);
        }
    }

    public function updateCycle($cycle_id) {
        try {
            $auth = requireAuth();
            if ($auth['role'] !== 'admin') {
                respondError('Unauthorized: Admin access required', 403);
                return;
            }

            $data = getJsonBody();

            $updates = [];
            $params = [':id' => $cycle_id];

            if (isset($data['name'])) {
                $updates[] = 'name = :name';
                $params[':name'] = $data['name'];
            }

            if (isset($data['description'])) {
                $updates[] = 'description = :description';
                $params[':description'] = $data['description'];
            }

            if (empty($updates)) {
                respondError('No fields to update', 400);
                return;
            }

            $query = "UPDATE class_cycles SET " . implode(', ', $updates) . ", updated_at = NOW() WHERE id = :id";
            $stmt = $this->connection->prepare($query);
            $result = $stmt->execute($params);

            if ($result && $stmt->rowCount() > 0) {
                respondSuccess('Cycle updated successfully');
            } else {
                respondError('Cycle not found or no changes made', 404);
            }
        } catch (Exception $e) {
            respondError('Error updating cycle: ' . $e->getMessage(), 500);
        }
    }

    public function deleteCycle($cycle_id) {
        try {
            $auth = requireAuth();
            if ($auth['role'] !== 'admin') {
                respondError('Unauthorized: Admin access required', 403);
                return;
            }

            $query = "DELETE FROM class_cycles WHERE id = :id";
            $stmt = $this->connection->prepare($query);
            $result = $stmt->execute([':id' => $cycle_id]);

            if ($result && $stmt->rowCount() > 0) {
                respondSuccess('Cycle deleted successfully');
            } else {
                respondError('Cycle not found', 404);
            }
        } catch (Exception $e) {
            respondError('Error deleting cycle: ' . $e->getMessage(), 500);
        }
    }

    public function deleteSpecialization($spec_id) {
        try {
            $auth = requireAuth();
            if ($auth['role'] !== 'admin') {
                respondError('Unauthorized: Admin access required', 403);
                return;
            }

            $query = "DELETE FROM specializations WHERE id = :id";
            $stmt = $this->connection->prepare($query);
            $result = $stmt->execute([':id' => $spec_id]);

            if ($result && $stmt->rowCount() > 0) {
                respondSuccess('Specialization deleted successfully');
            } else {
                respondError('Specialization not found', 404);
            }
        } catch (Exception $e) {
            respondError('Error deleting specialization: ' . $e->getMessage(), 500);
        }
    }
}
?>