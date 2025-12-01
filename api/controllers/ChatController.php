<?php
/**
 * Chat Controller
 * Campus Event Management System
 */

class ChatController {
    private $db;

    public function __construct($db) {
        $this->db = $db;
    }

    /**
     * Get messages for event
     */
    public function getMessages($eventId) {
        $auth = authenticate();
        $currentUser = $auth->getUser();

        // Verify event exists
        $stmt = $this->db->prepare("SELECT id, title FROM events WHERE id = ?");
        $stmt->execute([$eventId]);
        $event = $stmt->fetch();

        if (!$event) {
            Response::notFound('Event not found');
        }

        // Check if user is registered for event (optional - can be removed for public chat)
        $stmt = $this->db->prepare("
            SELECT id FROM event_registrations 
            WHERE event_id = ? AND user_id = ? AND status != 'cancelled'
        ");
        $stmt->execute([$eventId, $currentUser['id']]);
        
        // Allow admins and registered users
        $isAdmin = in_array($currentUser['role'], [ROLE_SUPER_ADMIN, ROLE_ORG_ADMIN, ROLE_FACULTY]);
        if (!$stmt->fetch() && !$isAdmin) {
            Response::error('You must be registered for this event to view chat', 403);
        }

        $limit = isset($_GET['limit']) ? min(100, max(1, (int)$_GET['limit'])) : 50;
        $before = $_GET['before'] ?? null;

        $where = "cm.event_id = ? AND cm.is_deleted = 0";
        $params = [$eventId];

        if ($before) {
            $where .= " AND cm.id < ?";
            $params[] = $before;
        }

        $stmt = $this->db->prepare("
            SELECT cm.*, u.name, u.avatar, u.role as user_role,
                   p.message as parent_message, pu.name as parent_user_name
            FROM chat_messages cm
            JOIN users u ON cm.user_id = u.id
            LEFT JOIN chat_messages p ON cm.parent_id = p.id
            LEFT JOIN users pu ON p.user_id = pu.id
            WHERE $where
            ORDER BY cm.created_at DESC
            LIMIT ?
        ");
        $params[] = $limit;
        $stmt->execute($params);
        $messages = array_reverse($stmt->fetchAll());

        // Get pinned messages
        $stmt = $this->db->prepare("
            SELECT cm.*, u.name, u.avatar, u.role as user_role
            FROM chat_messages cm
            JOIN users u ON cm.user_id = u.id
            WHERE cm.event_id = ? AND cm.is_pinned = 1 AND cm.is_deleted = 0
            ORDER BY cm.created_at DESC
        ");
        $stmt->execute([$eventId]);
        $pinnedMessages = $stmt->fetchAll();

        Response::success([
            'messages' => $messages,
            'pinned' => $pinnedMessages,
            'event' => $event
        ]);
    }

    /**
     * Send message
     */
    public function sendMessage($eventId) {
        $auth = authenticate();
        $currentUser = $auth->getUser();

        $data = json_decode(file_get_contents('php://input'), true);

        if (empty($data['message'])) {
            Response::error('Message is required', 400);
        }

        // Verify event exists
        $stmt = $this->db->prepare("SELECT id FROM events WHERE id = ?");
        $stmt->execute([$eventId]);
        
        if (!$stmt->fetch()) {
            Response::notFound('Event not found');
        }

        // Check if user can send messages
        $stmt = $this->db->prepare("
            SELECT id FROM event_registrations 
            WHERE event_id = ? AND user_id = ? AND status != 'cancelled'
        ");
        $stmt->execute([$eventId, $currentUser['id']]);
        
        $isAdmin = in_array($currentUser['role'], [ROLE_SUPER_ADMIN, ROLE_ORG_ADMIN, ROLE_FACULTY]);
        if (!$stmt->fetch() && !$isAdmin) {
            Response::error('You must be registered for this event to send messages', 403);
        }

        // Insert message
        $stmt = $this->db->prepare("
            INSERT INTO chat_messages (event_id, user_id, message, message_type, attachment_url, parent_id)
            VALUES (?, ?, ?, ?, ?, ?)
        ");
        $stmt->execute([
            $eventId,
            $currentUser['id'],
            $data['message'],
            $data['message_type'] ?? 'text',
            $data['attachment_url'] ?? null,
            $data['parent_id'] ?? null
        ]);

        $messageId = $this->db->lastInsertId();

        // Get the inserted message with user info
        $stmt = $this->db->prepare("
            SELECT cm.*, u.name, u.avatar, u.role as user_role
            FROM chat_messages cm
            JOIN users u ON cm.user_id = u.id
            WHERE cm.id = ?
        ");
        $stmt->execute([$messageId]);
        $message = $stmt->fetch();

        Response::created($message, 'Message sent');
    }

    /**
     * Delete message
     */
    public function deleteMessage($messageId) {
        $auth = authenticate();
        $currentUser = $auth->getUser();

        $stmt = $this->db->prepare("SELECT * FROM chat_messages WHERE id = ?");
        $stmt->execute([$messageId]);
        $message = $stmt->fetch();

        if (!$message) {
            Response::notFound('Message not found');
        }

        // Check permission - own message or admin
        $isAdmin = in_array($currentUser['role'], [ROLE_SUPER_ADMIN, ROLE_ORG_ADMIN]);
        if ($message['user_id'] != $currentUser['id'] && !$isAdmin) {
            Response::forbidden();
        }

        $stmt = $this->db->prepare("
            UPDATE chat_messages SET is_deleted = 1, deleted_by = ? WHERE id = ?
        ");
        $stmt->execute([$currentUser['id'], $messageId]);

        Response::success(null, 'Message deleted');
    }

    /**
     * Pin/unpin message
     */
    public function togglePin($messageId) {
        $auth = requireRole([ROLE_SUPER_ADMIN, ROLE_ORG_ADMIN, ROLE_FACULTY]);

        $stmt = $this->db->prepare("SELECT * FROM chat_messages WHERE id = ?");
        $stmt->execute([$messageId]);
        $message = $stmt->fetch();

        if (!$message) {
            Response::notFound('Message not found');
        }

        $newPinStatus = !$message['is_pinned'];

        $stmt = $this->db->prepare("UPDATE chat_messages SET is_pinned = ? WHERE id = ?");
        $stmt->execute([$newPinStatus, $messageId]);

        Response::success(['is_pinned' => $newPinStatus], $newPinStatus ? 'Message pinned' : 'Message unpinned');
    }
}

