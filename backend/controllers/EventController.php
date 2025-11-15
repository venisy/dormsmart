<?php
/**
 * Event Controller
 */

class EventController {
    private $connection;

    public function __construct($connection) {
        $this->connection = $connection;
    }

    public function handleRequest($method, $id, $routes) {
        $auth = requireAuth();

        if ($method === 'GET') {
            $this->getEvents($auth);
        } elseif ($method === 'POST') {
            $this->createEvent($auth);
        } else {
            respondError('Invalid endpoint', 404);
        }
    }

    private function getEvents($auth) {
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

        $query = "SELECT id, title, date, created_by, created_at FROM events 
                  WHERE group_id = :group_id 
                  ORDER BY date ASC";

        $stmt = $this->connection->prepare($query);
        $stmt->execute([':group_id' => $group['id']]);

        $events = $stmt->fetchAll(PDO::FETCH_ASSOC);
        respond($events);
    }

    private function createEvent($auth) {
        $data = getJsonBody();

        $required = ['title', 'date'];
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

        // Create event
        $event_id = uniqid('event_', true);

        $query = "INSERT INTO events (id, group_id, title, date, created_by)
                  VALUES (:id, :group_id, :title, :date, :created_by)";

        $stmt = $this->connection->prepare($query);
        $result = $stmt->execute([
            ':id' => $event_id,
            ':group_id' => $group['id'],
            ':title' => $data['title'],
            ':date' => $data['date'],
            ':created_by' => $auth['user_id']
        ]);

        if (!$result) {
            respondError('Failed to create event', 500);
        }

        respondSuccess('Event created successfully', ['id' => $event_id], 201);
    }
}
