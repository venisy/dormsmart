<?php
/**
 * Admin Controller
 */

class AdminController {
    private $connection;

    public function __construct($connection) {
        $this->connection = $connection;
    }

    public function handleRequest($method, $routes) {
        $auth = requireAuth();

        if ($auth['role'] !== 'admin') {
            respondError('Unauthorized: Admin access required', 403);
        }

        $resource = $routes[1] ?? '';
        $action = $routes[2] ?? '';
        // Support both /admin/resource/{id} and /admin/resource/action/{id}
        $id = $routes[2] ?? $routes[3] ?? '';

        if ($resource === 'users' && $method === 'POST' && $action === 'create') {
            $this->createAdmin($auth);
        } elseif ($resource === 'users' && $method === 'POST' && $action === 'delete') {
            $this->deleteAdmin($auth, getJsonBody()['id'] ?? null);
        } elseif ($resource === 'users' && $method === 'GET') {
            $this->getAdmins($auth);
        } elseif ($resource === 'users' && $method === 'DELETE' && $action) {
            $this->deleteAdmin($auth, $action);
        } elseif ($resource === 'students' && $method === 'POST' && $action === 'create') {
            $this->createStudent($auth);
        } elseif ($resource === 'students' && $method === 'GET' && $action === 'pending') {
            // Explicit pending endpoint
            $this->getPendingStudents($auth);
        } elseif ($resource === 'students' && $method === 'GET' && $action === 'validation') {
            // Validation queue endpoint
            $this->getStudentsForValidation($auth);
        } elseif ($resource === 'students' && $method === 'GET') {
            $this->getAllStudents($auth);
        } elseif ($resource === 'students' && $method === 'PUT' && $id) {
            $this->updateStudentStatus($auth, $id);
        } elseif ($resource === 'dorms' && $method === 'POST') {
            $this->createDorm($auth);
        } elseif ($resource === 'dorms' && $method === 'PUT' && $id) {
            $this->updateDorm($auth, $id);
        } elseif ($resource === 'dorms' && $method === 'GET') {
            $this->getDorms($auth);
        } elseif ($resource === 'maintenance-requests' && $method === 'PUT' && $id) {
            $this->updateMaintenanceStatus($auth, $id);
        } elseif ($resource === 'maintenance-requests' && $method === 'GET') {
            $this->getMaintenanceRequests($auth);
        } else {
            respondError('Invalid admin endpoint', 404);
        }
    }

    private function createAdmin($auth) {
        try {
            $data = getJsonBody();

            // Validate
            $required = ['name', 'email', 'password'];
            foreach ($required as $field) {
                if (empty($data[$field])) {
                    respondError("$field is required", 400);
                }
            }

            // Check email exists
            $query = "SELECT id FROM users WHERE email = :email";
            $stmt = $this->connection->prepare($query);
            $stmt->execute([':email' => $data['email']]);

            if ($stmt->rowCount() > 0) {
                respondError('Email already exists', 409);
            }

            // Create admin
            $admin_id = uniqid('admin_', true);
            $hashed_password = hashPassword($data['password']);

            $query = "INSERT INTO users (id, name, email, password, role, status, filiere, photo_url)
                      VALUES (:id, :name, :email, :password, :role, :status, :filiere, :photo)";

            $stmt = $this->connection->prepare($query);
            $result = $stmt->execute([
                ':id' => $admin_id,
                ':name' => $data['name'],
                ':email' => $data['email'],
                ':password' => $hashed_password,
                ':role' => 'admin',
                ':status' => 'active',
                ':filiere' => 'Administration',
                ':photo' => null
            ]);

            if (!$result) {
                respondError('Failed to create admin', 500);
            }

            respondSuccess('Admin created successfully', ['id' => $admin_id], 201);
        } catch (Exception $e) {
            respondError('Error creating admin: ' . $e->getMessage(), 500);
        }
    }

    private function createStudent($auth) {
        try {
            $data = getJsonBody();

            // Validate required fields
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

            // Create student - admin-created students are directly approved and active
            $student_id = uniqid('user_', true);
            $hashed_password = hashPassword($data['password']);

            $query = "INSERT INTO users (id, name, email, password, whatsapp_number, role, status, validation_status, filiere, class_id, student_number, dorm_id, room_number, photo_url)
                      VALUES (:id, :name, :email, :password, :whatsapp, :role, :status, :validation_status, :filiere, :class_id, :student_number, :dorm_id, :room_number, :photo)";

            $stmt = $this->connection->prepare($query);
            $result = $stmt->execute([
                ':id' => $student_id,
                ':name' => $data['name'],
                ':email' => $data['email'],
                ':password' => $hashed_password,
                ':whatsapp' => $data['whatsapp_number'] ?? null,
                ':role' => 'student',
                ':status' => 'active',
                ':validation_status' => 'approved',
                ':filiere' => $data['filiere'],
                ':class_id' => $data['class_id'] ?? null,
                ':student_number' => $data['student_number'] ?? null,
                ':dorm_id' => $data['dorm_id'] ?? null,
                ':room_number' => $data['room_number'] ?? null,
                ':photo' => $data['photo_url'] ?? null
            ]);

            if (!$result) {
                respondError('Failed to create student', 500);
            }

            respondSuccess('Student created successfully', ['id' => $student_id], 201);
        } catch (Exception $e) {
            respondError('Error creating student: ' . $e->getMessage(), 500);
        }
    }

    private function getAllStudents($auth) {
        try {
            $page = $_GET['page'] ?? 1;
            $limit = $_GET['limit'] ?? 10;
            $status = $_GET['status'] ?? 'all';

            $offset = ($page - 1) * $limit;

            $where = "WHERE role = 'student'";
            if ($status !== 'all') {
                $where .= " AND status = '$status'";
            }

            // Get total count
            $query = "SELECT COUNT(*) as total FROM users $where";
            $stmt = $this->connection->prepare($query);
            $stmt->execute();
            $total = $stmt->fetch(PDO::FETCH_ASSOC)['total'];

            // Get students
            $query = "SELECT id, name, email, whatsapp_number, status, filiere, student_number, dorm_id, room_number, photo_url, created_at
                      FROM users $where
                      ORDER BY created_at DESC
                      LIMIT :limit OFFSET :offset";

            $stmt = $this->connection->prepare($query);
            $stmt->bindValue(':limit', (int)$limit, PDO::PARAM_INT);
            $stmt->bindValue(':offset', (int)$offset, PDO::PARAM_INT);
            $stmt->execute();

            $students = $stmt->fetchAll(PDO::FETCH_ASSOC);

            respond([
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

    private function getPendingStudents($auth) {
        try {
            $page = $_GET['page'] ?? 1;
            $limit = $_GET['limit'] ?? 10;
            $offset = ($page - 1) * $limit;

            // Get total count of pending
            $query = "SELECT COUNT(*) as total FROM users WHERE role = 'student' AND validation_status = 'pending'";
            $stmt = $this->connection->prepare($query);
            $stmt->execute();
            $total = $stmt->fetch(PDO::FETCH_ASSOC)['total'];

            // Get pending students
            $query = "SELECT id, name, email, whatsapp_number, status, filiere, student_number, dorm_id, room_number, photo_url, validation_status, created_at
                      FROM users 
                      WHERE role = 'student' AND validation_status = 'pending'
                      ORDER BY created_at DESC
                      LIMIT :limit OFFSET :offset";

            $stmt = $this->connection->prepare($query);
            $stmt->bindValue(':limit', (int)$limit, PDO::PARAM_INT);
            $stmt->bindValue(':offset', (int)$offset, PDO::PARAM_INT);
            $stmt->execute();

            $students = $stmt->fetchAll(PDO::FETCH_ASSOC);

            respond([
                'data' => $students,
                'pagination' => [
                    'page' => (int)$page,
                    'limit' => (int)$limit,
                    'total' => (int)$total,
                    'pages' => ceil($total / $limit)
                ]
            ]);
        } catch (Exception $e) {
            respondError('Error retrieving pending students: ' . $e->getMessage(), 500);
        }
    }

    private function getStudentsForValidation($auth) {
        try {
            $page = $_GET['page'] ?? 1;
            $limit = $_GET['limit'] ?? 10;
            $offset = ($page - 1) * $limit;

            // Get total count of students pending validation
            $query = "SELECT COUNT(*) as total FROM users WHERE role = 'student' AND validation_status = 'pending'";
            $stmt = $this->connection->prepare($query);
            $stmt->execute();
            $total = $stmt->fetch(PDO::FETCH_ASSOC)['total'];

            // Get students for validation
            $query = "SELECT id, name, email, whatsapp_number, status, filiere, class_id, student_number, dorm_id, room_number, photo_url, validation_status, created_at
                      FROM users 
                      WHERE role = 'student' AND validation_status = 'pending'
                      ORDER BY created_at DESC
                      LIMIT :limit OFFSET :offset";

            $stmt = $this->connection->prepare($query);
            $stmt->bindValue(':limit', (int)$limit, PDO::PARAM_INT);
            $stmt->bindValue(':offset', (int)$offset, PDO::PARAM_INT);
            $stmt->execute();

            $students = $stmt->fetchAll(PDO::FETCH_ASSOC);

            respond([
                'data' => $students,
                'pagination' => [
                    'page' => (int)$page,
                    'limit' => (int)$limit,
                    'total' => (int)$total,
                    'pages' => ceil($total / $limit)
                ]
            ]);
        } catch (Exception $e) {
            respondError('Error retrieving students for validation: ' . $e->getMessage(), 500);
        }
    }

    private function updateStudentStatus($auth, $student_id) {
        try {
            $data = getJsonBody();

            if (empty($data['validation_status']) && empty($data['status'])) {
                respondError('validation_status or status is required', 400);
            }

            $updates = [];
            $params = [':id' => $student_id];

            // Handle validation_status (approve/reject)
            if (isset($data['validation_status'])) {
                $updates[] = 'validation_status = :validation_status';
                $params[':validation_status'] = $data['validation_status'];
            }

            // Handle status changes
            if (isset($data['status'])) {
                $updates[] = 'status = :status';
                $params[':status'] = $data['status'];
            }

            if (isset($data['dorm_id'])) {
                $updates[] = 'dorm_id = :dorm_id';
                $params[':dorm_id'] = $data['dorm_id'];
            }

            if (isset($data['room_number'])) {
                $updates[] = 'room_number = :room_number';
                $params[':room_number'] = $data['room_number'];
            }

            if (isset($data['student_number'])) {
                $updates[] = 'student_number = :student_number';
                $params[':student_number'] = $data['student_number'];
            }

            if (isset($data['specialization_id'])) {
                $updates[] = 'class_id = :class_id';
                $params[':class_id'] = $data['specialization_id'];
            }

            $updates[] = 'updated_at = NOW()';

            $query = "UPDATE users SET " . implode(', ', $updates) . " WHERE id = :id AND role = 'student'";

            $stmt = $this->connection->prepare($query);
            $result = $stmt->execute($params);

            if (!$result) {
                respondError('Failed to update student', 500);
            }

            // If the student was approved, generate a unique student_number if not already set
            if (isset($data['validation_status']) && $data['validation_status'] === 'approved') {
                try {
                    $chk = $this->connection->prepare("SELECT student_number FROM users WHERE id = :id");
                    $chk->execute([':id' => $student_id]);
                    $row = $chk->fetch(PDO::FETCH_ASSOC);

                    if ($row && empty($row['student_number'])) {
                        $attempts = 0;
                        $generated = null;
                        do {
                            $candidate = 'S' . date('Y') . strtoupper(substr(md5(uniqid('', true)), 0, 6));
                            $u = $this->connection->prepare("SELECT id FROM users WHERE student_number = :sn LIMIT 1");
                            $u->execute([':sn' => $candidate]);
                            $exists = $u->rowCount() > 0;
                            if (!$exists) {
                                $generated = $candidate;
                                break;
                            }
                            $attempts++;
                        } while ($attempts < 5);

                        if ($generated) {
                            $upd = $this->connection->prepare("UPDATE users SET student_number = :sn WHERE id = :id");
                            $upd->execute([':sn' => $generated, ':id' => $student_id]);
                        }
                    }
                } catch (Exception $e) {
                    error_log('Failed to generate student_number: ' . $e->getMessage());
                }
            }

            // Create notification for student about their status change
            if (isset($data['validation_status'])) {
                $this->createValidationNotification($student_id, $data['validation_status']);
            }

            respondSuccess('Student updated successfully');
        } catch (Exception $e) {
            respondError('Error updating student: ' . $e->getMessage(), 500);
        }
    }

    private function createValidationNotification($student_id, $validation_status) {
        try {
            $notif_id = uniqid('notif_', true);
            
            if ($validation_status === 'approved') {
                $title = 'Bienvenue!';
                $message = 'Votre compte a été validé par l\'administrateur. Vous pouvez maintenant accéder à votre tableau de bord.';
            } else {
                $title = 'Inscription rejetée';
                $message = 'Malheureusement, votre inscription a été rejetée. Veuillez contacter l\'administrateur pour plus de détails.';
            }

            $query = "INSERT INTO notifications (id, user_id, type, title, message, href, is_read)
                      VALUES (:id, :user_id, :type, :title, :message, :href, :is_read)";
            
            $stmt = $this->connection->prepare($query);
            $stmt->execute([
                ':id' => $notif_id,
                ':user_id' => $student_id,
                ':type' => 'validation',
                ':title' => $title,
                ':message' => $message,
                ':href' => '/student/dashboard',
                ':is_read' => 0
            ]);
        } catch (Exception $e) {
            // Silently fail - don't break the status update
            error_log('Failed to create validation notification: ' . $e->getMessage());
        }
    }

    private function createDorm($auth) {
        try {
            $data = getJsonBody();

            $required = ['name', 'number_of_rooms'];
            foreach ($required as $field) {
                if (empty($data[$field])) {
                    respondError("$field is required", 400);
                }
            }

            $dorm_id = uniqid('dorm_', true);

            $query = "INSERT INTO dorms (id, name, description, number_of_rooms, image_url)
                      VALUES (:id, :name, :description, :rooms, :image)";

            $stmt = $this->connection->prepare($query);
            $result = $stmt->execute([
                ':id' => $dorm_id,
                ':name' => $data['name'],
                ':description' => $data['description'] ?? null,
                ':rooms' => (int)$data['number_of_rooms'],
                ':image' => $data['image_url'] ?? null
            ]);

            if (!$result) {
                respondError('Failed to create dorm', 500);
            }

            respondSuccess('Dorm created successfully', ['id' => $dorm_id], 201);
        } catch (Exception $e) {
            respondError('Error creating dorm: ' . $e->getMessage(), 500);
        }
    }

    private function getDorms($auth) {
        try {
            $query = "SELECT id, name, description, number_of_rooms, satisfaction_rate, maintenance_score, image_url, created_at FROM dorms ORDER BY created_at DESC";
            $stmt = $this->connection->prepare($query);
            $stmt->execute();
            $dorms = $stmt->fetchAll(PDO::FETCH_ASSOC);

            respond(['data' => $dorms]);
        } catch (Exception $e) {
            respondError('Error retrieving dorms: ' . $e->getMessage(), 500);
        }
    }

    private function getAdmins($auth) {
        try {
            $query = "SELECT id, name, email, whatsapp_number, role, status, filiere, photo_url, created_at FROM users WHERE role = 'admin' ORDER BY created_at DESC";
            $stmt = $this->connection->prepare($query);
            $stmt->execute();
            $admins = $stmt->fetchAll(PDO::FETCH_ASSOC);

            respond(['data' => $admins]);
        } catch (Exception $e) {
            respondError('Error retrieving admins: ' . $e->getMessage(), 500);
        }
    }

    private function deleteAdmin($auth, $admin_id) {
        try {
            if (empty($admin_id)) {
                respondError('Admin id is required', 400);
            }

            if (!isset($auth['user_id'])) {
                respondError('Unauthorized', 401);
            }

            if ($auth['user_id'] === $admin_id) {
                respondError('Cannot delete yourself', 400);
            }

            // Ensure target is admin
            $check = $this->connection->prepare("SELECT role FROM users WHERE id = :id");
            $check->execute([':id' => $admin_id]);
            $row = $check->fetch(PDO::FETCH_ASSOC);
            if (!$row) {
                respondError('Admin not found', 404);
            }
            if ($row['role'] !== 'admin') {
                respondError('User is not an admin', 400);
            }

            $stmt = $this->connection->prepare("DELETE FROM users WHERE id = :id");
            $res = $stmt->execute([':id' => $admin_id]);
            if ($res === false) {
                $err = $stmt->errorInfo();
                error_log('Failed to delete admin: ' . json_encode($err));
                respondError('Failed to delete admin', 500);
            }

            respondSuccess('Admin deleted successfully');
        } catch (Exception $e) {
            error_log('Exception in deleteAdmin: ' . $e->getMessage());
            respondError('Failed to delete admin: ' . $e->getMessage(), 500);
        }
    }

    private function updateDorm($auth, $dorm_id) {
        try {
            $data = getJsonBody();

            $updates = [];
            $params = [':id' => $dorm_id];

            if (isset($data['name'])) {
                $updates[] = 'name = :name';
                $params[':name'] = $data['name'];
            }

            if (isset($data['description'])) {
                $updates[] = 'description = :description';
                $params[':description'] = $data['description'];
            }

            if (isset($data['number_of_rooms'])) {
                $updates[] = 'number_of_rooms = :rooms';
                $params[':rooms'] = (int)$data['number_of_rooms'];
            }

            if (empty($updates)) {
                respondError('No fields to update', 400);
            }

            $updates[] = 'updated_at = NOW()';

            $query = "UPDATE dorms SET " . implode(', ', $updates) . " WHERE id = :id";
            
            $stmt = $this->connection->prepare($query);
            $result = $stmt->execute($params);

            if (!$result) {
                respondError('Failed to update dorm', 500);
            }

            respondSuccess('Dorm updated successfully');
        } catch (Exception $e) {
            respondError('Error updating dorm: ' . $e->getMessage(), 500);
        }
    }

    private function getMaintenanceRequests($auth) {
        try {
            $page = $_GET['page'] ?? 1;
            $limit = $_GET['limit'] ?? 10;
            $status = $_GET['status'] ?? 'all';
            $offset = ($page - 1) * $limit;

            $where = "WHERE 1=1";
            if ($status !== 'all') {
                $where .= " AND status = '$status'";
            }

            $query = "SELECT COUNT(*) as total FROM maintenance_requests $where";
            $stmt = $this->connection->prepare($query);
            $stmt->execute();
            $total = $stmt->fetch(PDO::FETCH_ASSOC)['total'];

            $query = "SELECT id, student_id, dorm_name, room_number, description, status, priority, notes, created_at, updated_at
                      FROM maintenance_requests $where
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
                    'page' => (int)$page,
                    'limit' => (int)$limit,
                    'total' => (int)$total,
                    'pages' => ceil($total / $limit)
                ]
            ]);
        } catch (Exception $e) {
            respondError('Error retrieving maintenance requests: ' . $e->getMessage(), 500);
        }
    }

    private function updateMaintenanceStatus($auth, $request_id) {
        try {
            $data = getJsonBody();

            if (empty($data['status'])) {
                respondError('Status is required', 400);
            }

            $updates = ['status = :status'];
            $params = [
                ':status' => $data['status'],
                ':id' => $request_id
            ];

            if (isset($data['notes'])) {
                $updates[] = 'notes = :notes';
                $params[':notes'] = $data['notes'];
            }

            if (isset($data['priority'])) {
                $updates[] = 'priority = :priority';
                $params[':priority'] = $data['priority'];
            }

            $updates[] = 'updated_at = NOW()';

            $query = "UPDATE maintenance_requests SET " . implode(', ', $updates) . " WHERE id = :id";

            $stmt = $this->connection->prepare($query);
            $result = $stmt->execute($params);

            if (!$result) {
                respondError('Failed to update request', 500);
            }

            respondSuccess('Maintenance request updated successfully');
        } catch (Exception $e) {
            respondError('Error updating request: ' . $e->getMessage(), 500);
        }
    }
}
?>