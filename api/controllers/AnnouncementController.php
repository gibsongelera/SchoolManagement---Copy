<?php
/**
 * Announcement Controller
 * Campus Event Management System
 */

class AnnouncementController {
    private $db;

    public function __construct($db) {
        $this->db = $db;
    }

    /**
     * List announcements
     */
    public function index() {
        $auth = new AuthMiddleware();
        $auth->optionalAuth();
        $currentUser = $auth->getUser();

        $page = isset($_GET['page']) ? max(1, (int)$_GET['page']) : 1;
        $limit = isset($_GET['limit']) ? min(50, max(1, (int)$_GET['limit'])) : 20;
        $offset = ($page - 1) * $limit;

        $eventId = $_GET['event_id'] ?? null;
        $global = isset($_GET['global']);

        $where = ["a.is_active = 1"];
        $params = [];

        if ($eventId) {
            $where[] = "a.event_id = ?";
            $params[] = $eventId;
        }

        if ($global) {
            $where[] = "a.is_global = 1";
        }

        // Filter by expiry
        $where[] = "(a.expires_at IS NULL OR a.expires_at > NOW())";

        $whereClause = 'WHERE ' . implode(' AND ', $where);

        // Get total count
        $stmt = $this->db->prepare("SELECT COUNT(*) as total FROM announcements a $whereClause");
        $stmt->execute($params);
        $total = $stmt->fetch()['total'];

        // Get announcements
        $stmt = $this->db->prepare("
            SELECT a.*, 
                   e.title as event_title,
                   u.name as created_by_name
            FROM announcements a
            LEFT JOIN events e ON a.event_id = e.id
            LEFT JOIN users u ON a.created_by = u.id
            $whereClause
            ORDER BY a.priority DESC, a.created_at DESC
            LIMIT ? OFFSET ?
        ");
        $params[] = $limit;
        $params[] = $offset;
        $stmt->execute($params);
        $announcements = $stmt->fetchAll();

        Response::paginated($announcements, [
            'total' => (int)$total,
            'page' => $page,
            'limit' => $limit,
            'total_pages' => ceil($total / $limit)
        ]);
    }

    /**
     * Get single announcement
     */
    public function show($id) {
        $stmt = $this->db->prepare("
            SELECT a.*, 
                   e.title as event_title,
                   u.name as created_by_name
            FROM announcements a
            LEFT JOIN events e ON a.event_id = e.id
            LEFT JOIN users u ON a.created_by = u.id
            WHERE a.id = ?
        ");
        $stmt->execute([$id]);
        $announcement = $stmt->fetch();

        if (!$announcement) {
            Response::notFound('Announcement not found');
        }

        Response::success($announcement);
    }

    /**
     * Create announcement
     */
    public function create() {
        $auth = requireRole([ROLE_SUPER_ADMIN, ROLE_ORG_ADMIN, ROLE_FACULTY]);
        $currentUser = $auth->getUser();

        $data = json_decode(file_get_contents('php://input'), true);

        $validator = new Validator($data);
        $validator->required('title')->maxLength('title', 200)
                  ->required('message');

        if ($validator->fails()) {
            Response::validationError($validator->errors());
        }

        // If event-specific, verify event exists and user has permission
        if (!empty($data['event_id'])) {
            $stmt = $this->db->prepare("SELECT * FROM events WHERE id = ?");
            $stmt->execute([$data['event_id']]);
            $event = $stmt->fetch();

            if (!$event) {
                Response::error('Event not found', 404);
            }

            if ($currentUser['role'] === ROLE_FACULTY && $event['created_by'] != $currentUser['id']) {
                Response::forbidden();
            }
        }

        // Only super admin can create global announcements
        $isGlobal = false;
        if (!empty($data['is_global']) && $currentUser['role'] === ROLE_SUPER_ADMIN) {
            $isGlobal = true;
        }

        $stmt = $this->db->prepare("
            INSERT INTO announcements (event_id, title, message, priority, created_by, is_global, target_audience, scheduled_at, expires_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        ");
        $stmt->execute([
            $data['event_id'] ?? null,
            $data['title'],
            $data['message'],
            $data['priority'] ?? 'normal',
            $currentUser['id'],
            $isGlobal,
            $data['target_audience'] ?? 'all',
            $data['scheduled_at'] ?? null,
            $data['expires_at'] ?? null
        ]);

        $announcementId = $this->db->lastInsertId();

        // Send notifications to relevant users
        $this->notifyUsers($announcementId, $data['event_id'] ?? null, $isGlobal, $data['target_audience'] ?? 'all', $data['title']);

        $stmt = $this->db->prepare("SELECT * FROM announcements WHERE id = ?");
        $stmt->execute([$announcementId]);
        $announcement = $stmt->fetch();

        Response::created($announcement, 'Announcement created successfully');
    }

    /**
     * Update announcement
     */
    public function update($id) {
        $auth = requireRole([ROLE_SUPER_ADMIN, ROLE_ORG_ADMIN, ROLE_FACULTY]);
        $currentUser = $auth->getUser();

        $stmt = $this->db->prepare("SELECT * FROM announcements WHERE id = ?");
        $stmt->execute([$id]);
        $announcement = $stmt->fetch();

        if (!$announcement) {
            Response::notFound('Announcement not found');
        }

        if ($currentUser['role'] !== ROLE_SUPER_ADMIN && $announcement['created_by'] != $currentUser['id']) {
            Response::forbidden();
        }

        $data = json_decode(file_get_contents('php://input'), true);

        $allowedFields = ['title', 'message', 'priority', 'target_audience', 'expires_at', 'is_active'];

        $updates = [];
        $params = [];

        foreach ($allowedFields as $field) {
            if (isset($data[$field])) {
                $updates[] = "$field = ?";
                $params[] = $data[$field];
            }
        }

        if (empty($updates)) {
            Response::error('No valid fields to update', 400);
        }

        $params[] = $id;
        $stmt = $this->db->prepare("UPDATE announcements SET " . implode(', ', $updates) . " WHERE id = ?");
        $stmt->execute($params);

        $stmt = $this->db->prepare("SELECT * FROM announcements WHERE id = ?");
        $stmt->execute([$id]);
        $announcement = $stmt->fetch();

        Response::success($announcement, 'Announcement updated successfully');
    }

    /**
     * Delete announcement
     */
    public function delete($id) {
        $auth = requireRole([ROLE_SUPER_ADMIN, ROLE_ORG_ADMIN, ROLE_FACULTY]);
        $currentUser = $auth->getUser();

        $stmt = $this->db->prepare("SELECT * FROM announcements WHERE id = ?");
        $stmt->execute([$id]);
        $announcement = $stmt->fetch();

        if (!$announcement) {
            Response::notFound('Announcement not found');
        }

        if ($currentUser['role'] !== ROLE_SUPER_ADMIN && $announcement['created_by'] != $currentUser['id']) {
            Response::forbidden();
        }

        $stmt = $this->db->prepare("UPDATE announcements SET is_active = 0 WHERE id = ?");
        $stmt->execute([$id]);

        Response::success(null, 'Announcement deleted successfully');
    }

    /**
     * Send notifications to users
     */
    private function notifyUsers($announcementId, $eventId, $isGlobal, $targetAudience, $title) {
        $userIds = [];

        if ($isGlobal) {
            // Notify all active users
            $stmt = $this->db->prepare("SELECT id FROM users WHERE is_active = 1");
            $stmt->execute();
        } elseif ($eventId) {
            if ($targetAudience === 'registered') {
                // Notify registered users
                $stmt = $this->db->prepare("
                    SELECT user_id as id FROM event_registrations 
                    WHERE event_id = ? AND status NOT IN ('cancelled')
                ");
                $stmt->execute([$eventId]);
            } elseif ($targetAudience === 'attended') {
                // Notify attended users
                $stmt = $this->db->prepare("
                    SELECT user_id as id FROM attendance_logs WHERE event_id = ?
                ");
                $stmt->execute([$eventId]);
            } else {
                // All registered
                $stmt = $this->db->prepare("
                    SELECT user_id as id FROM event_registrations 
                    WHERE event_id = ? AND status NOT IN ('cancelled')
                ");
                $stmt->execute([$eventId]);
            }
        } else {
            return; // No users to notify
        }

        $users = $stmt->fetchAll();

        foreach ($users as $user) {
            $notifStmt = $this->db->prepare("
                INSERT INTO notifications (user_id, type, title, message, link, data)
                VALUES (?, 'announcement', ?, 'New announcement posted', ?, ?)
            ");
            $notifStmt->execute([
                $user['id'],
                $title,
                $eventId ? "/events/$eventId" : "/announcements",
                json_encode(['announcement_id' => $announcementId, 'event_id' => $eventId])
            ]);
        }
    }
}

