<?php
/**
 * Badge Controller
 * Campus Event Management System
 */

class BadgeController {
    private $db;

    public function __construct($db) {
        $this->db = $db;
    }

    /**
     * List all badges
     */
    public function index() {
        $auth = new AuthMiddleware();
        $auth->optionalAuth();
        $currentUser = $auth->getUser();

        $stmt = $this->db->prepare("
            SELECT b.*,
                   (SELECT COUNT(*) FROM user_badges ub WHERE ub.badge_id = b.id) as earned_count
            FROM badges b
            WHERE b.is_active = 1
            ORDER BY b.criteria_value ASC
        ");
        $stmt->execute();
        $badges = $stmt->fetchAll();

        // If user is logged in, mark which badges they have
        if ($currentUser) {
            $stmt = $this->db->prepare("SELECT badge_id, earned_at FROM user_badges WHERE user_id = ?");
            $stmt->execute([$currentUser['id']]);
            $userBadges = [];
            while ($row = $stmt->fetch()) {
                $userBadges[$row['badge_id']] = $row['earned_at'];
            }

            foreach ($badges as &$badge) {
                $badge['earned'] = isset($userBadges[$badge['id']]);
                $badge['earned_at'] = $userBadges[$badge['id']] ?? null;
            }
        }

        Response::success($badges);
    }

    /**
     * Get single badge details
     */
    public function show($id) {
        $stmt = $this->db->prepare("
            SELECT b.*,
                   (SELECT COUNT(*) FROM user_badges ub WHERE ub.badge_id = b.id) as earned_count
            FROM badges b
            WHERE b.id = ?
        ");
        $stmt->execute([$id]);
        $badge = $stmt->fetch();

        if (!$badge) {
            Response::notFound('Badge not found');
        }

        // Get recent earners
        $stmt = $this->db->prepare("
            SELECT u.id, u.name, u.avatar, ub.earned_at
            FROM user_badges ub
            JOIN users u ON ub.user_id = u.id
            WHERE ub.badge_id = ?
            ORDER BY ub.earned_at DESC
            LIMIT 10
        ");
        $stmt->execute([$id]);
        $badge['recent_earners'] = $stmt->fetchAll();

        Response::success($badge);
    }

    /**
     * Create badge (admin only)
     */
    public function create() {
        $auth = requireRole([ROLE_SUPER_ADMIN]);

        $data = json_decode(file_get_contents('php://input'), true);

        $validator = new Validator($data);
        $validator->required('name')->maxLength('name', 100)
                  ->required('criteria_type')
                  ->required('criteria_value');

        if ($validator->fails()) {
            Response::validationError($validator->errors());
        }

        $stmt = $this->db->prepare("
            INSERT INTO badges (name, description, icon, color, badge_type, criteria_type, criteria_value, points_reward)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        ");
        $stmt->execute([
            $data['name'],
            $data['description'] ?? null,
            $data['icon'] ?? 'award',
            $data['color'] ?? '#f39c12',
            $data['badge_type'] ?? 'achievement',
            $data['criteria_type'],
            $data['criteria_value'],
            $data['points_reward'] ?? 0
        ]);

        $badgeId = $this->db->lastInsertId();

        $stmt = $this->db->prepare("SELECT * FROM badges WHERE id = ?");
        $stmt->execute([$badgeId]);
        $badge = $stmt->fetch();

        Response::created($badge, 'Badge created successfully');
    }

    /**
     * Update badge
     */
    public function update($id) {
        $auth = requireRole([ROLE_SUPER_ADMIN]);

        $stmt = $this->db->prepare("SELECT * FROM badges WHERE id = ?");
        $stmt->execute([$id]);
        $badge = $stmt->fetch();

        if (!$badge) {
            Response::notFound('Badge not found');
        }

        $data = json_decode(file_get_contents('php://input'), true);

        $allowedFields = ['name', 'description', 'icon', 'color', 'badge_type', 'criteria_type', 'criteria_value', 'points_reward', 'is_active'];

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
        $stmt = $this->db->prepare("UPDATE badges SET " . implode(', ', $updates) . " WHERE id = ?");
        $stmt->execute($params);

        $stmt = $this->db->prepare("SELECT * FROM badges WHERE id = ?");
        $stmt->execute([$id]);
        $badge = $stmt->fetch();

        Response::success($badge, 'Badge updated successfully');
    }

    /**
     * Award badge to user manually
     */
    public function awardToUser() {
        $auth = requireRole([ROLE_SUPER_ADMIN]);

        $data = json_decode(file_get_contents('php://input'), true);

        if (empty($data['user_id']) || empty($data['badge_id'])) {
            Response::error('User ID and Badge ID are required', 400);
        }

        // Check if already has badge
        $stmt = $this->db->prepare("SELECT * FROM user_badges WHERE user_id = ? AND badge_id = ?");
        $stmt->execute([$data['user_id'], $data['badge_id']]);
        
        if ($stmt->fetch()) {
            Response::error('User already has this badge', 409);
        }

        // Get badge details
        $stmt = $this->db->prepare("SELECT * FROM badges WHERE id = ?");
        $stmt->execute([$data['badge_id']]);
        $badge = $stmt->fetch();

        if (!$badge) {
            Response::notFound('Badge not found');
        }

        // Award badge
        $stmt = $this->db->prepare("
            INSERT INTO user_badges (user_id, badge_id, event_id) VALUES (?, ?, ?)
        ");
        $stmt->execute([
            $data['user_id'],
            $data['badge_id'],
            $data['event_id'] ?? null
        ]);

        // Award points
        if ($badge['points_reward'] > 0) {
            $stmt = $this->db->prepare("UPDATE users SET points = points + ? WHERE id = ?");
            $stmt->execute([$badge['points_reward'], $data['user_id']]);

            $stmt = $this->db->prepare("
                INSERT INTO points_history (user_id, points, action_type, description)
                VALUES (?, ?, 'badge', ?)
            ");
            $stmt->execute([
                $data['user_id'],
                $badge['points_reward'],
                "Earned badge: {$badge['name']}"
            ]);
        }

        // Notify user
        $stmt = $this->db->prepare("
            INSERT INTO notifications (user_id, type, title, message, link, data)
            VALUES (?, 'badge', 'New Badge Awarded!', ?, '/profile/badges', ?)
        ");
        $stmt->execute([
            $data['user_id'],
            "You've been awarded the '{$badge['name']}' badge!",
            json_encode(['badge_id' => $badge['id']])
        ]);

        Response::success(null, 'Badge awarded successfully');
    }
}

