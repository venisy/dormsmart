<?php
/**
 * Grocery Controller
 */

class GroceryController {
    private $connection;

    public function __construct($connection) {
        $this->connection = $connection;
    }

    public function handleRequest($method, $id, $routes) {
        $auth = requireAuth();

        if ($method === 'GET') {
            $this->getGroceryItems($auth);
        } elseif ($method === 'POST') {
            $this->addGroceryItem($auth);
        } elseif ($method === 'PUT' && isset($routes[3])) {
            $this->markItemBought($auth, $routes[3]);
        } else {
            respondError('Invalid endpoint', 404);
        }
    }

    private function getGroceryItems($auth) {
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

        $query = "SELECT id, item_name, quantity, unit, is_bought, bought_by, added_by, created_at 
                  FROM grocery_items 
                  WHERE group_id = :group_id 
                  ORDER BY is_bought ASC, created_at DESC";

        $stmt = $this->connection->prepare($query);
        $stmt->execute([':group_id' => $group['id']]);

        $items = $stmt->fetchAll(PDO::FETCH_ASSOC);
        respond($items);
    }

    private function addGroceryItem($auth) {
        $data = getJsonBody();

        $required = ['item_name', 'quantity', 'unit'];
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

        // Create grocery item
        $item_id = uniqid('grocery_', true);

        $query = "INSERT INTO grocery_items (id, group_id, item_name, quantity, unit, added_by)
                  VALUES (:id, :group_id, :item_name, :quantity, :unit, :added_by)";

        $stmt = $this->connection->prepare($query);
        $result = $stmt->execute([
            ':id' => $item_id,
            ':group_id' => $group['id'],
            ':item_name' => $data['item_name'],
            ':quantity' => $data['quantity'],
            ':unit' => $data['unit'],
            ':added_by' => $auth['user_id']
        ]);

        if (!$result) {
            respondError('Failed to add grocery item', 500);
        }

        respondSuccess('Grocery item added successfully', ['id' => $item_id], 201);
    }

    private function markItemBought($auth, $item_id) {
        // Check if item exists and get group info
        $query = "SELECT gi.group_id FROM grocery_items gi WHERE gi.id = :item_id";
        $stmt = $this->connection->prepare($query);
        $stmt->execute([':item_id' => $item_id]);

        if ($stmt->rowCount() === 0) {
            respondError('Item not found', 404);
        }

        $item = $stmt->fetch(PDO::FETCH_ASSOC);

        // Verify user is in the group
        $query = "SELECT 1 FROM roommate_group_members rgm 
                  WHERE rgm.group_id = :group_id AND rgm.user_id = :user_id";
        $stmt = $this->connection->prepare($query);
        $stmt->execute([
            ':group_id' => $item['group_id'],
            ':user_id' => $auth['user_id']
        ]);

        if ($stmt->rowCount() === 0) {
            respondError('Unauthorized', 403);
        }

        // Mark item as bought
        $query = "UPDATE grocery_items SET is_bought = 1, bought_by = :user_id 
                  WHERE id = :item_id";
        $stmt = $this->connection->prepare($query);
        $result = $stmt->execute([
            ':user_id' => $auth['user_id'],
            ':item_id' => $item_id
        ]);

        if (!$result) {
            respondError('Failed to update item', 500);
        }

        respondSuccess('Item marked as bought');
    }
}
