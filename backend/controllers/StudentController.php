<?php
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../helpers/response.php';
require_once __DIR__ . '/../helpers/auth.php';

class StudentController {
    private $connection;

    public function __construct($connection = null) {
        if ($connection === null) {
            $db = new Database();
            $this->connection = $db->getConnection();
        } else {
            $this->connection = $connection;
        }
    }

    public function createStudent() {
        try {
            $data = getJsonBody();

            if (empty($data['name']) || empty($data['email']) || empty($data['password'])) {
                respondError('Name, email, and password are required', 400);
                return;
            }

            // Check if email exists
            $query = "SELECT id FROM users WHERE email = :email";
            $stmt = $this->connection->prepare($query);
            $stmt->execute([':email' => $data['email']]);

            if ($stmt->rowCount() > 0) {
                respondError('Email already exists', 409);
                return;
            }

            $student_id = uniqid('user_', true);
            $hashed_password = hashPassword($data['password']);

            // New students go to pending validation
            $query = "INSERT INTO users (id, name, email, password, whatsapp_number, role, status, validation_status, filiere, specialization_id, student_number, photo_url)
                      VALUES (:id, :name, :email, :password, :whatsapp, :role, :status, :validation_status, :filiere, :specialization_id, :student_number, :photo)";
            
            $stmt = $this->connection->prepare($query);
            $result = $stmt->execute([
                ':id' => $student_id,
                ':name' => $data['name'],
                ':email' => $data['email'],
                ':password' => $hashed_password,
                ':whatsapp' => $data['whatsapp_number'] ?? null,
                ':role' => 'student',
                ':status' => 'active',
                ':validation_status' => 'pending',
                ':filiere' => $data['filiere'] ?? null,
                ':specialization_id' => $data['specialization_id'] ?? null,
                ':student_number' => $data['student_number'] ?? null,
                ':photo' => $data['photo_url'] ?? null
            ]);

            if ($result) {
                respondSuccess('Student created successfully. Awaiting admin approval.', ['id' => $student_id], 201);
            } else {
                respondError('Failed to create student', 500);
            }
        } catch (Exception $e) {
            respondError('Error creating student: ' . $e->getMessage(), 500);
        }
    }

    public function getAllStudents() {
        try {
            $page = $_GET['page'] ?? 1;
            $limit = $_GET['limit'] ?? 20;
            $status = $_GET['status'] ?? 'all';
            $filiere = $_GET['filiere'] ?? 'all';

            $offset = ($page - 1) * $limit;

            // Only show approved and active students
            $where = "WHERE role = 'student' AND validation_status = 'approved' AND status = 'active'";
            $params = [];

            if ($status !== 'all') {
                $where .= " AND status = :status";
                $params[':status'] = $status;
            }

            if ($filiere !== 'all') {
                $where .= " AND filiere = :filiere";
                $params[':filiere'] = $filiere;
            }

            // Get total count
            $query = "SELECT COUNT(*) as total FROM users $where";
            $stmt = $this->connection->prepare($query);
            $stmt->execute($params);
            $total = $stmt->fetch(PDO::FETCH_ASSOC)['total'];

            // Get students
            $query = "SELECT id, name, email, whatsapp_number, role, status, filiere, specialization_id, student_number, dorm_id, room_number, photo_url, created_at, updated_at
                      FROM users $where
                      ORDER BY created_at DESC
                      LIMIT :limit OFFSET :offset";

            $stmt = $this->connection->prepare($query);
            foreach ($params as $key => $value) {
                $stmt->bindValue($key, $value);
            }
            $stmt->bindValue(':limit', (int)$limit, PDO::PARAM_INT);
            $stmt->bindValue(':offset', (int)$offset, PDO::PARAM_INT);
            $stmt->execute();

            $students = $stmt->fetchAll(PDO::FETCH_ASSOC);

            respondSuccess('Students retrieved successfully', [
                'data' => $students,
                'pagination' => [
                    'page' => (int)$page,
                    'limit' => (int)$limit,
                    'total' => (int)$total,
                    'pages' => ceil($total / $limit)
                ]
            ]);
        } catch (Exception $e) {
            respondError('Error retrieving students: ' . $e->getMessage(), 500);
        }
    }

    public function getStudentById($student_id) {
        try {
            $query = "SELECT id, name, email, whatsapp_number, role, status, filiere, specialization_id, student_number, dorm_id, room_number, photo_url, created_at, updated_at
                      FROM users WHERE id = :id AND role = 'student'";
            
            $stmt = $this->connection->prepare($query);
            $stmt->execute([':id' => $student_id]);

            if ($stmt->rowCount() === 0) {
                respondError('Student not found', 404);
                return;
            }

            $student = $stmt->fetch(PDO::FETCH_ASSOC);
            respondSuccess('Student retrieved successfully', $student);
        } catch (Exception $e) {
            respondError('Error retrieving student: ' . $e->getMessage(), 500);
        }
    }

    public function updateStudent($student_id) {
        try {
            $auth = requireAuth();

            $data = getJsonBody();

            if (empty($data)) {
                respondError('No fields to update', 400);
                return;
            }

            $updates = [];
            $params = [':id' => $student_id];

            if (isset($data['name'])) {
                $updates[] = 'name = :name';
                $params[':name'] = $data['name'];
            }

            if (isset($data['email'])) {
                $updates[] = 'email = :email';
                $params[':email'] = $data['email'];
            }

            if (isset($data['whatsapp_number'])) {
                $updates[] = 'whatsapp_number = :whatsapp';
                $params[':whatsapp'] = $data['whatsapp_number'];
            }

            if (isset($data['filiere'])) {
                $updates[] = 'filiere = :filiere';
                $params[':filiere'] = $data['filiere'];
            }

            if (isset($data['status'])) {
                $updates[] = 'status = :status';
                $params[':status'] = $data['status'];
            }

            if (isset($data['specialization_id'])) {
                $updates[] = 'specialization_id = :specialization_id';
                $params[':specialization_id'] = $data['specialization_id'];
            }

            if (isset($data['student_number'])) {
                $updates[] = 'student_number = :student_number';
                $params[':student_number'] = $data['student_number'];
            }

            if (isset($data['dorm_id'])) {
                $updates[] = 'dorm_id = :dorm_id';
                $params[':dorm_id'] = $data['dorm_id'];
            }

            if (isset($data['room_number'])) {
                $updates[] = 'room_number = :room_number';
                $params[':room_number'] = $data['room_number'];
            }

            if (isset($data['photo_url'])) {
                $updates[] = 'photo_url = :photo_url';
                $params[':photo_url'] = $data['photo_url'];
            }

            if (empty($updates)) {
                respondError('No fields to update', 400);
                return;
            }

            $updates[] = 'updated_at = NOW()';

            $query = "UPDATE users SET " . implode(', ', $updates) . " WHERE id = :id AND role = 'student'";
            $stmt = $this->connection->prepare($query);
            $result = $stmt->execute($params);

            if ($result && $stmt->rowCount() > 0) {
                respondSuccess('Student updated successfully');
            } else {
                respondError('Student not found', 404);
            }
        } catch (Exception $e) {
            respondError('Error updating student: ' . $e->getMessage(), 500);
        }
    }

    public function deleteStudent($student_id) {
        try {
            $auth = requireAuth();
            if ($auth['role'] !== 'admin') {
                respondError('Unauthorized: Admin access required', 403);
                return;
            }

            $query = "DELETE FROM users WHERE id = :id AND role = 'student'";
            $stmt = $this->connection->prepare($query);
            $result = $stmt->execute([':id' => $student_id]);

            if ($result && $stmt->rowCount() > 0) {
                respondSuccess('Student deleted successfully');
            } else {
                respondError('Student not found', 404);
            }
        } catch (Exception $e) {
            respondError('Error deleting student: ' . $e->getMessage(), 500);
        }
    }
}
?>