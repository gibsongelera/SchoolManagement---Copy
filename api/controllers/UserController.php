<?php
/**
 * User Controller
 * Campus Event Management System
 */

class UserController {
    private $db;

    public function __construct($db) {
        $this->db = $db;
    }

    /**
     * List all users (admin only)
     */
    public function index() {
        $auth = requireRole([ROLE_SUPER_ADMIN, ROLE_ORG_ADMIN]);
        
        $page = isset($_GET['page']) ? max(1, (int)$_GET['page']) : 1;
        $limit = isset($_GET['limit']) ? min(100, max(1, (int)$_GET['limit'])) : 20;
        $offset = ($page - 1) * $limit;

        $search = $_GET['search'] ?? '';
        $role = $_GET['role'] ?? '';
        $status = $_GET['status'] ?? '';

        $where = [];
        $params = [];

        if ($search) {
            $where[] = "(name LIKE ? OR email LIKE ? OR student_id LIKE ?)";
            $searchTerm = "%$search%";
            $params = array_merge($params, [$searchTerm, $searchTerm, $searchTerm]);
        }

        if ($role) {
            $where[] = "role = ?";
            $params[] = $role;
        }

        if ($status === 'active') {
            $where[] = "is_active = 1";
        } elseif ($status === 'inactive') {
            $where[] = "is_active = 0";
        }

        $whereClause = $where ? 'WHERE ' . implode(' AND ', $where) : '';

        // Get total count
        $stmt = $this->db->prepare("SELECT COUNT(*) as total FROM users $whereClause");
        $stmt->execute($params);
        $total = $stmt->fetch()['total'];

        // Get users
        $stmt = $this->db->prepare("
            SELECT id, student_id, email, name, role, avatar, points, department, phone, is_active, created_at
            FROM users
            $whereClause
            ORDER BY created_at DESC
            LIMIT ? OFFSET ?
        ");
        $params[] = $limit;
        $params[] = $offset;
        $stmt->execute($params);
        $users = $stmt->fetchAll();

        Response::paginated($users, [
            'total' => (int)$total,
            'page' => $page,
            'limit' => $limit,
            'total_pages' => ceil($total / $limit)
        ]);
    }

    /**
     * Get single user
     */
    public function show($id) {
        $auth = new AuthMiddleware();
        $auth->authenticate();
        $currentUser = $auth->getUser();

        // Users can view their own profile, admins can view any
        if ($currentUser['id'] != $id && !$auth->isAdmin()) {
            Response::forbidden();
        }

        $stmt = $this->db->prepare("
            SELECT id, student_id, email, name, role, avatar, points, department, phone, is_active, created_at
            FROM users WHERE id = ?
        ");
        $stmt->execute([$id]);
        $user = $stmt->fetch();

        if (!$user) {
            Response::notFound('User not found');
        }

        // Get user stats
        $stats = $this->getUserStats($id);
        $user['stats'] = $stats;

        // Get recent badges
        $stmt = $this->db->prepare("
            SELECT b.id, b.name, b.description, b.icon, b.color, ub.earned_at
            FROM user_badges ub
            JOIN badges b ON ub.badge_id = b.id
            WHERE ub.user_id = ?
            ORDER BY ub.earned_at DESC
            LIMIT 5
        ");
        $stmt->execute([$id]);
        $user['recent_badges'] = $stmt->fetchAll();

        Response::success($user);
    }

    /**
     * Create new user (admin only)
     */
    public function create() {
        $auth = requireRole([ROLE_SUPER_ADMIN]);

        $data = json_decode(file_get_contents('php://input'), true);

        $validator = new Validator($data);
        $validator->required('name')->minLength('name', 2)
                  ->required('email')->email('email')
                  ->required('password')->minLength('password', 8)
                  ->required('role')->in('role', [ROLE_SUPER_ADMIN, ROLE_ORG_ADMIN, ROLE_FACULTY, ROLE_STUDENT]);

        if ($validator->fails()) {
            Response::validationError($validator->errors());
        }

        // Check email uniqueness
        $stmt = $this->db->prepare("SELECT id FROM users WHERE email = ?");
        $stmt->execute([$data['email']]);
        if ($stmt->fetch()) {
            Response::error('Email already exists', 409);
        }

        $hashedPassword = password_hash($data['password'], PASSWORD_DEFAULT);

        $stmt = $this->db->prepare("
            INSERT INTO users (student_id, email, password, name, role, department, phone, is_active)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        ");
        $stmt->execute([
            $data['student_id'] ?? null,
            $data['email'],
            $hashedPassword,
            $data['name'],
            $data['role'],
            $data['department'] ?? null,
            $data['phone'] ?? null,
            $data['is_active'] ?? true
        ]);

        $userId = $this->db->lastInsertId();

        $stmt = $this->db->prepare("
            SELECT id, student_id, email, name, role, avatar, points, department, phone, is_active, created_at
            FROM users WHERE id = ?
        ");
        $stmt->execute([$userId]);
        $user = $stmt->fetch();

        Response::created($user, 'User created successfully');
    }

    /**
     * Update user
     */
    public function update($id) {
        $auth = new AuthMiddleware();
        $auth->authenticate();
        $currentUser = $auth->getUser();

        // Users can update their own profile, admins can update any
        if ($currentUser['id'] != $id && !$auth->isSuperAdmin()) {
            Response::forbidden();
        }

        $stmt = $this->db->prepare("SELECT * FROM users WHERE id = ?");
        $stmt->execute([$id]);
        $user = $stmt->fetch();

        if (!$user) {
            Response::notFound('User not found');
        }

        $data = json_decode(file_get_contents('php://input'), true);

        // Build update query
        $updates = [];
        $params = [];
        
        $allowedFields = ['name', 'phone', 'department', 'avatar'];
        
        // Only super admin can update these fields
        if ($auth->isSuperAdmin()) {
            $allowedFields = array_merge($allowedFields, ['role', 'is_active', 'student_id', 'email']);
        }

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
        $stmt = $this->db->prepare("UPDATE users SET " . implode(', ', $updates) . " WHERE id = ?");
        $stmt->execute($params);

        $stmt = $this->db->prepare("
            SELECT id, student_id, email, name, role, avatar, points, department, phone, is_active, created_at
            FROM users WHERE id = ?
        ");
        $stmt->execute([$id]);
        $updatedUser = $stmt->fetch();

        Response::success($updatedUser, 'User updated successfully');
    }

    /**
     * Delete user (admin only)
     */
    public function delete($id) {
        $auth = requireRole([ROLE_SUPER_ADMIN]);
        $currentUser = $auth->getUser();

        if ($currentUser['id'] == $id) {
            Response::error('Cannot delete your own account', 400);
        }

        $stmt = $this->db->prepare("SELECT id FROM users WHERE id = ?");
        $stmt->execute([$id]);
        if (!$stmt->fetch()) {
            Response::notFound('User not found');
        }

        // Soft delete - just deactivate
        $stmt = $this->db->prepare("UPDATE users SET is_active = 0 WHERE id = ?");
        $stmt->execute([$id]);

        Response::success(null, 'User deactivated successfully');
    }

    /**
     * Get user badges
     */
    public function getUserBadges($id) {
        $auth = new AuthMiddleware();
        $auth->optionalAuth();

        $stmt = $this->db->prepare("
            SELECT b.id, b.name, b.description, b.icon, b.color, b.badge_type, ub.earned_at, e.title as event_title
            FROM user_badges ub
            JOIN badges b ON ub.badge_id = b.id
            LEFT JOIN events e ON ub.event_id = e.id
            WHERE ub.user_id = ?
            ORDER BY ub.earned_at DESC
        ");
        $stmt->execute([$id]);
        $badges = $stmt->fetchAll();

        Response::success($badges);
    }

    /**
     * Get user events
     */
    public function getUserEvents($id) {
        $auth = new AuthMiddleware();
        $auth->authenticate();
        $currentUser = $auth->getUser();

        if ($currentUser['id'] != $id && !$auth->isAdmin()) {
            Response::forbidden();
        }

        $type = $_GET['type'] ?? 'registered';

        if ($type === 'attended') {
            $stmt = $this->db->prepare("
                SELECT e.*, al.qr_scanned_at as attended_at, o.name as organization_name
                FROM attendance_logs al
                JOIN events e ON al.event_id = e.id
                LEFT JOIN organizations o ON e.organization_id = o.id
                WHERE al.user_id = ?
                ORDER BY al.qr_scanned_at DESC
            ");
        } else {
            $stmt = $this->db->prepare("
                SELECT e.*, er.status as registration_status, er.registered_at, o.name as organization_name
                FROM event_registrations er
                JOIN events e ON er.event_id = e.id
                LEFT JOIN organizations o ON e.organization_id = o.id
                WHERE er.user_id = ?
                ORDER BY er.registered_at DESC
            ");
        }

        $stmt->execute([$id]);
        $events = $stmt->fetchAll();

        Response::success($events);
    }

    /**
     * Get user points history
     */
    public function getPointsHistory($id) {
        $auth = new AuthMiddleware();
        $auth->authenticate();
        $currentUser = $auth->getUser();

        if ($currentUser['id'] != $id && !$auth->isAdmin()) {
            Response::forbidden();
        }

        $stmt = $this->db->prepare("
            SELECT ph.*, e.title as event_title
            FROM points_history ph
            LEFT JOIN events e ON ph.event_id = e.id
            WHERE ph.user_id = ?
            ORDER BY ph.created_at DESC
            LIMIT 50
        ");
        $stmt->execute([$id]);
        $history = $stmt->fetchAll();

        Response::success($history);
    }

    /**
     * Get user statistics
     */
    private function getUserStats($userId) {
        $stats = [];

        // Events registered
        $stmt = $this->db->prepare("SELECT COUNT(*) as count FROM event_registrations WHERE user_id = ?");
        $stmt->execute([$userId]);
        $stats['events_registered'] = (int)$stmt->fetch()['count'];

        // Events attended
        $stmt = $this->db->prepare("SELECT COUNT(*) as count FROM attendance_logs WHERE user_id = ?");
        $stmt->execute([$userId]);
        $stats['events_attended'] = (int)$stmt->fetch()['count'];

        // Badges earned
        $stmt = $this->db->prepare("SELECT COUNT(*) as count FROM user_badges WHERE user_id = ?");
        $stmt->execute([$userId]);
        $stats['badges_earned'] = (int)$stmt->fetch()['count'];

        // Feedback given
        $stmt = $this->db->prepare("SELECT COUNT(*) as count FROM feedback WHERE user_id = ?");
        $stmt->execute([$userId]);
        $stats['feedback_given'] = (int)$stmt->fetch()['count'];

        // Total points
        $stmt = $this->db->prepare("SELECT points FROM users WHERE id = ?");
        $stmt->execute([$userId]);
        $stats['total_points'] = (int)$stmt->fetch()['points'];

        // Leaderboard rank
        $stmt = $this->db->prepare("
            SELECT COUNT(*) + 1 as rank FROM users 
            WHERE points > (SELECT points FROM users WHERE id = ?) AND is_active = 1
        ");
        $stmt->execute([$userId]);
        $stats['leaderboard_rank'] = (int)$stmt->fetch()['rank'];

        return $stats;
    }
}

