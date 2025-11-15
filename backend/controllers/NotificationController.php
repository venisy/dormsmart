<?php
/**
 * Notification Controller
 */

class NotificationController {
    private $connection;

    public function __construct($connection) {
        $this->connection = $connection;
    }

    public function handleRequest($method, $id, $routes) {
        try {
            $auth = requireAuth();

            if ($method === 'GET' && isset($routes[2]) && $routes[2] === 'count') {
                $this->getUnreadCount($auth);
            } elseif ($method === 'GET') {
                $this->getNotifications($auth);
            } elseif ($method === 'PUT' && isset($routes[2]) && $routes[2] === 'mark-read') {
                $this->markAsRead($auth);
            } else {
                respondError('Invalid endpoint', 404);
            }
        } catch (Exception $e) {
            respondError('Notification error: ' . $e->getMessage(), 500);
        }
    }

    private function getUnreadCount($auth) {
        try {
            $query = "SELECT COUNT(*) as total FROM notifications WHERE user_id = :user_id AND is_read = FALSE";
            $stmt = $this->connection->prepare($query);
            $stmt->execute([':user_id' => $auth['user_id']]);
            $result = $stmt->fetch(PDO::FETCH_ASSOC);

            respond([
                'unread_count' => (int)$result['total']
            ]);
        } catch (Exception $e) {
            respondError('Failed to get unread count: ' . $e->getMessage(), 500);
        }
    }

    private function getNotifications($auth) {
        try {
            $limit = $_GET['limit'] ?? 50;
            $offset = $_GET['offset'] ?? 0;

            $query = "SELECT id, type, title, message, href, is_read, created_at
                      FROM notifications
                      WHERE user_id = :user_id
                      ORDER BY created_at DESC
                      LIMIT :limit OFFSET :offset";

            $stmt = $this->connection->prepare($query);
            $stmt->bindValue(':user_id', $auth['user_id']);
            $stmt->bindValue(':limit', (int)$limit, PDO::PARAM_INT);
            $stmt->bindValue(':offset', (int)$offset, PDO::PARAM_INT);
            $stmt->execute();

            $notifications = $stmt->fetchAll(PDO::FETCH_ASSOC);
            
            // Get total count
            $countQuery = "SELECT COUNT(*) as total FROM notifications WHERE user_id = :user_id";
            $countStmt = $this->connection->prepare($countQuery);
            $countStmt->execute([':user_id' => $auth['user_id']]);
            $total = $countStmt->fetch(PDO::FETCH_ASSOC)['total'];

            respond([
                'data' => $notifications,
                'pagination' => [
                    'limit' => (int)$limit,
                    'offset' => (int)$offset,
                    'total' => (int)$total
                ]
            ]);
        } catch (Exception $e) {
            respondError('Failed to retrieve notifications: ' . $e->getMessage(), 500);
        }
    }

    private function markAsRead($auth) {
        try {
            $data = getJsonBody();

            if (empty($data['notification_ids']) || !is_array($data['notification_ids'])) {
                respondError('notification_ids array is required', 400);
            }

            // Mark all notifications as read for user
            if (isset($data['mark_all']) && $data['mark_all']) {
                $query = "UPDATE notifications SET is_read = TRUE WHERE user_id = :user_id";
                $stmt = $this->connection->prepare($query);
                $result = $stmt->execute([':user_id' => $auth['user_id']]);
            } else {
                // Mark specific notifications
                $placeholders = implode(',', array_fill(0, count($data['notification_ids']), '?'));
                $query = "UPDATE notifications SET is_read = TRUE WHERE user_id = ? AND id IN ($placeholders)";
                
                $params = [$auth['user_id']];
                $params = array_merge($params, $data['notification_ids']);
                
                $stmt = $this->connection->prepare($query);
                $result = $stmt->execute($params);
            }

            if (!$result) {
                respondError('Failed to update notifications', 500);
            }

            respondSuccess('Notifications marked as read');
        } catch (Exception $e) {
            respondError('Error marking notifications: ' . $e->getMessage(), 500);
        }
    }
}
?>