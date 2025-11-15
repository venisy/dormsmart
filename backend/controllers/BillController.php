<?php
/**
 * Bill Controller
 */

class BillController {
    private $connection;

    public function __construct($connection) {
        $this->connection = $connection;
    }

    public function handleRequest($method, $id, $routes) {
        $auth = requireAuth();

        if ($method === 'GET') {
            $this->getBills($auth);
        } elseif ($method === 'POST') {
            $this->createBill($auth);
        } elseif ($method === 'POST' && $routes[1] === 'pay') {
            $this->payBill($auth, $id);
        } else {
            respondError('Invalid endpoint', 404);
        }
    }

    private function getBills($auth) {
        // Get user's group
        $query = "SELECT dorm_id, room_number FROM users WHERE id = :id";
        $stmt = $this->connection->prepare($query);
        $stmt->execute([':id' => $auth['user_id']]);

        if ($stmt->rowCount() === 0) {
            respondError('User not found', 404);
        }

        $user = $stmt->fetch(PDO::FETCH_ASSOC);

        $query = "SELECT id FROM roommate_groups WHERE dorm_id = :dorm_id AND room_number = :room_number";
        $stmt = $this->connection->prepare($query);
        $stmt->execute([
            ':dorm_id' => $user['dorm_id'],
            ':room_number' => $user['room_number']
        ]);

        if ($stmt->rowCount() === 0) {
            respond([]);
            return;
        }

        $group = $stmt->fetch(PDO::FETCH_ASSOC);

        // Get bills with participants
        $query = "SELECT id, title, amount, payer_id, created_at FROM bills WHERE group_id = :group_id ORDER BY created_at DESC";
        $stmt = $this->connection->prepare($query);
        $stmt->execute([':group_id' => $group['id']]);

        $bills = $stmt->fetchAll(PDO::FETCH_ASSOC);

        // Add participants to each bill
        foreach ($bills as &$bill) {
            $query = "SELECT user_id, amount, is_paid FROM bill_participants WHERE bill_id = :bill_id";
            $stmt = $this->connection->prepare($query);
            $stmt->execute([':bill_id' => $bill['id']]);
            
            $bill['participants'] = $stmt->fetchAll(PDO::FETCH_ASSOC);
        }

        respond($bills);
    }

    private function createBill($auth) {
        $data = getJsonBody();

        $required = ['title', 'amount', 'participants'];
        foreach ($required as $field) {
            if (empty($data[$field])) {
                respondError("$field is required", 400);
            }
        }

        // Get user's group
        $query = "SELECT dorm_id, room_number FROM users WHERE id = :id";
        $stmt = $this->connection->prepare($query);
        $stmt->execute([':id' => $auth['user_id']]);

        $user = $stmt->fetch(PDO::FETCH_ASSOC);

        $query = "SELECT id FROM roommate_groups WHERE dorm_id = :dorm_id AND room_number = :room_number";
        $stmt = $this->connection->prepare($query);
        $stmt->execute([
            ':dorm_id' => $user['dorm_id'],
            ':room_number' => $user['room_number']
        ]);

        if ($stmt->rowCount() === 0) {
            respondError('No roommate group found', 400);
        }

        $group = $stmt->fetch(PDO::FETCH_ASSOC);

        // Create bill
        $bill_id = uniqid('bill_', true);

        $query = "INSERT INTO bills (id, group_id, title, amount, payer_id)
                  VALUES (:id, :group_id, :title, :amount, :payer_id)";

        $stmt = $this->connection->prepare($query);
        $result = $stmt->execute([
            ':id' => $bill_id,
            ':group_id' => $group['id'],
            ':title' => $data['title'],
            ':amount' => (float)$data['amount'],
            ':payer_id' => $auth['user_id']
        ]);

        if (!$result) {
            respondError('Failed to create bill', 500);
        }

        // Add participants
        foreach ($data['participants'] as $participant) {
            $part_id = uniqid('part_', true);
            $query = "INSERT INTO bill_participants (id, bill_id, user_id, amount, is_paid)
                      VALUES (:id, :bill_id, :user_id, :amount, :is_paid)";
            
            $stmt = $this->connection->prepare($query);
            $stmt->execute([
                ':id' => $part_id,
                ':bill_id' => $bill_id,
                ':user_id' => $participant['user_id'],
                ':amount' => (float)$participant['amount'],
                ':is_paid' => 0
            ]);
        }

        respondSuccess('Bill created successfully', ['id' => $bill_id], 201);
    }

    private function payBill($auth, $bill_id) {
        $data = getJsonBody();

        if (empty($data['participant_id'])) {
            respondError('participant_id is required', 400);
        }

        $query = "UPDATE bill_participants SET is_paid = TRUE 
                  WHERE bill_id = :bill_id AND user_id = :user_id";

        $stmt = $this->connection->prepare($query);
        $result = $stmt->execute([
            ':bill_id' => $bill_id,
            ':user_id' => $data['participant_id']
        ]);

        if (!$result) {
            respondError('Failed to process payment', 500);
        }

        respondSuccess('Payment recorded successfully');
    }
}
