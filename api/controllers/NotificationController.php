<?php
/**
 * Notification Controller
 * Campus Event Management System
 */

class NotificationController {
    private $db;

    public function __construct($db) {
        $this->db = $db;
    }

    /**
     * Get user notifications
     */
    public function index() {
        $auth = authenticate();
        $currentUser = $auth->getUser();

        $page = isset($_GET['page']) ? max(1, (int)$_GET['page']) : 1;
        $limit = isset($_GET['limit']) ? min(50, max(1, (int)$_GET['limit'])) : 20;
        $offset = ($page - 1) * $limit;

        $unreadOnly = isset($_GET['unread']);
        $type = $_GET['type'] ?? null;

        $where = ["user_id = ?"];
        $params = [$currentUser['id']];

        if ($unreadOnly) {
            $where[] = "is_read = 0";
        }

        if ($type) {
            $where[] = "type = ?";
            $params[] = $type;
        }

        $whereClause = 'WHERE ' . implode(' AND ', $where);

        // Get total count
        $stmt = $this->db->prepare("SELECT COUNT(*) as total FROM notifications $whereClause");
        $stmt->execute($params);
        $total = $stmt->fetch()['total'];

        // Get unread count
        $stmt = $this->db->prepare("SELECT COUNT(*) as count FROM notifications WHERE user_id = ? AND is_read = 0");
        $stmt->execute([$currentUser['id']]);
        $unreadCount = $stmt->fetch()['count'];

        // Get notifications
        $stmt = $this->db->prepare("
            SELECT * FROM notifications
            $whereClause
            ORDER BY created_at DESC
            LIMIT ? OFFSET ?
        ");
        $params[] = $limit;
        $params[] = $offset;
        $stmt->execute($params);
        $notifications = $stmt->fetchAll();

        // Parse JSON data
        foreach ($notifications as &$notif) {
            if ($notif['data']) {
                $notif['data'] = json_decode($notif['data'], true);
            }
        }

        Response::paginated($notifications, [
            'total' => (int)$total,
            'unread_count' => (int)$unreadCount,
            'page' => $page,
            'limit' => $limit,
            'total_pages' => ceil($total / $limit)
        ]);
    }

    /**
     * Mark notification as read
     */
    public function markAsRead($id) {
        $auth = authenticate();
        $currentUser = $auth->getUser();

        $stmt = $this->db->prepare("
            UPDATE notifications SET is_read = 1, read_at = NOW()
            WHERE id = ? AND user_id = ?
        ");
        $stmt->execute([$id, $currentUser['id']]);

        if ($stmt->rowCount() === 0) {
            Response::notFound('Notification not found');
        }

        Response::success(null, 'Notification marked as read');
    }

    /**
     * Mark all notifications as read
     */
    public function markAllAsRead() {
        $auth = authenticate();
        $currentUser = $auth->getUser();

        $stmt = $this->db->prepare("
            UPDATE notifications SET is_read = 1, read_at = NOW()
            WHERE user_id = ? AND is_read = 0
        ");
        $stmt->execute([$currentUser['id']]);

        Response::success(['marked' => $stmt->rowCount()], 'All notifications marked as read');
    }

    /**
     * Delete notification
     */
    public function delete($id) {
        $auth = authenticate();
        $currentUser = $auth->getUser();

        $stmt = $this->db->prepare("DELETE FROM notifications WHERE id = ? AND user_id = ?");
        $stmt->execute([$id, $currentUser['id']]);

        if ($stmt->rowCount() === 0) {
            Response::notFound('Notification not found');
        }

        Response::success(null, 'Notification deleted');
    }

    /**
     * Create notification (internal use)
     */
    public static function create($db, $userId, $type, $title, $message, $link = null, $data = null) {
        $stmt = $db->prepare("
            INSERT INTO notifications (user_id, type, title, message, link, data)
            VALUES (?, ?, ?, ?, ?, ?)
        ");
        $stmt->execute([
            $userId,
            $type,
            $title,
            $message,
            $link,
            $data ? json_encode($data) : null
        ]);

        return $db->lastInsertId();
    }

    /**
     * Create bulk notifications
     */
    public static function createBulk($db, $userIds, $type, $title, $message, $link = null, $data = null) {
        $stmt = $db->prepare("
            INSERT INTO notifications (user_id, type, title, message, link, data)
            VALUES (?, ?, ?, ?, ?, ?)
        ");

        $dataJson = $data ? json_encode($data) : null;

        foreach ($userIds as $userId) {
            $stmt->execute([
                $userId,
                $type,
                $title,
                $message,
                $link,
                $dataJson
            ]);
        }
    }
}

