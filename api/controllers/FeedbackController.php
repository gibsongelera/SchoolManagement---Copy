<?php
/**
 * Feedback Controller
 * Campus Event Management System
 */

class FeedbackController {
    private $db;

    public function __construct($db) {
        $this->db = $db;
    }

    /**
     * List feedback (admin view)
     */
    public function index() {
        $auth = requireRole([ROLE_SUPER_ADMIN, ROLE_ORG_ADMIN, ROLE_FACULTY]);

        $page = isset($_GET['page']) ? max(1, (int)$_GET['page']) : 1;
        $limit = isset($_GET['limit']) ? min(50, max(1, (int)$_GET['limit'])) : 20;
        $offset = ($page - 1) * $limit;

        $eventId = $_GET['event_id'] ?? null;

        $where = [];
        $params = [];

        if ($eventId) {
            $where[] = "f.event_id = ?";
            $params[] = $eventId;
        }

        $whereClause = $where ? 'WHERE ' . implode(' AND ', $where) : '';

        // Get total count
        $stmt = $this->db->prepare("SELECT COUNT(*) as total FROM feedback f $whereClause");
        $stmt->execute($params);
        $total = $stmt->fetch()['total'];

        // Get feedback
        $stmt = $this->db->prepare("
            SELECT f.*, 
                   CASE WHEN f.is_anonymous = 1 THEN 'Anonymous' ELSE u.name END as user_name,
                   CASE WHEN f.is_anonymous = 1 THEN NULL ELSE u.avatar END as user_avatar,
                   e.title as event_title
            FROM feedback f
            LEFT JOIN users u ON f.user_id = u.id
            LEFT JOIN events e ON f.event_id = e.id
            $whereClause
            ORDER BY f.created_at DESC
            LIMIT ? OFFSET ?
        ");
        $params[] = $limit;
        $params[] = $offset;
        $stmt->execute($params);
        $feedback = $stmt->fetchAll();

        // Parse JSON responses
        foreach ($feedback as &$item) {
            if ($item['responses']) {
                $item['responses'] = json_decode($item['responses'], true);
            }
        }

        Response::paginated($feedback, [
            'total' => (int)$total,
            'page' => $page,
            'limit' => $limit,
            'total_pages' => ceil($total / $limit)
        ]);
    }

    /**
     * Get single feedback
     */
    public function show($id) {
        $auth = requireRole([ROLE_SUPER_ADMIN, ROLE_ORG_ADMIN, ROLE_FACULTY]);

        $stmt = $this->db->prepare("
            SELECT f.*, 
                   CASE WHEN f.is_anonymous = 1 THEN 'Anonymous' ELSE u.name END as user_name,
                   e.title as event_title
            FROM feedback f
            LEFT JOIN users u ON f.user_id = u.id
            LEFT JOIN events e ON f.event_id = e.id
            WHERE f.id = ?
        ");
        $stmt->execute([$id]);
        $feedback = $stmt->fetch();

        if (!$feedback) {
            Response::notFound('Feedback not found');
        }

        if ($feedback['responses']) {
            $feedback['responses'] = json_decode($feedback['responses'], true);
        }

        Response::success($feedback);
    }

    /**
     * Submit feedback
     */
    public function create() {
        $auth = authenticate();
        $currentUser = $auth->getUser();

        $data = json_decode(file_get_contents('php://input'), true);

        $validator = new Validator($data);
        $validator->required('event_id')
                  ->required('overall_rating')->min('overall_rating', 1)->max('overall_rating', 5);

        if ($validator->fails()) {
            Response::validationError($validator->errors());
        }

        // Verify event exists
        $stmt = $this->db->prepare("SELECT * FROM events WHERE id = ?");
        $stmt->execute([$data['event_id']]);
        $event = $stmt->fetch();

        if (!$event) {
            Response::notFound('Event not found');
        }

        // Check if user attended the event
        $stmt = $this->db->prepare("
            SELECT * FROM attendance_logs WHERE event_id = ? AND user_id = ?
        ");
        $stmt->execute([$data['event_id'], $currentUser['id']]);
        
        if (!$stmt->fetch()) {
            Response::error('You must attend the event before giving feedback', 400);
        }

        // Check if already submitted feedback
        $stmt = $this->db->prepare("
            SELECT * FROM feedback WHERE event_id = ? AND user_id = ?
        ");
        $stmt->execute([$data['event_id'], $currentUser['id']]);
        
        if ($stmt->fetch()) {
            Response::error('You have already submitted feedback for this event', 409);
        }

        // Get feedback questions if any custom questions
        $responses = null;
        if (!empty($data['responses'])) {
            $responses = json_encode($data['responses']);
        }

        $stmt = $this->db->prepare("
            INSERT INTO feedback (event_id, user_id, overall_rating, comments, is_anonymous, responses)
            VALUES (?, ?, ?, ?, ?, ?)
        ");
        $stmt->execute([
            $data['event_id'],
            $currentUser['id'],
            $data['overall_rating'],
            $data['comments'] ?? null,
            $data['is_anonymous'] ?? false,
            $responses
        ]);

        // Award points for feedback
        $this->awardPoints($currentUser['id'], POINTS_FEEDBACK, 'feedback', 
            "Feedback for: {$event['title']}", $event['id']);

        // Check for feedback badge
        $this->checkFeedbackBadge($currentUser['id']);

        // Notify event creator
        $this->createNotification(
            $event['created_by'],
            NOTIF_FEEDBACK,
            'New Feedback Received',
            "Someone has submitted feedback for '{$event['title']}'.",
            "/events/{$event['id']}/feedback",
            ['event_id' => $event['id']]
        );

        Response::created(null, 'Feedback submitted successfully. Thank you!');
    }

    /**
     * Get feedback questions for event
     */
    public function getQuestions() {
        $eventId = $_GET['event_id'] ?? null;

        // Get default questions
        $stmt = $this->db->prepare("
            SELECT * FROM feedback_questions 
            WHERE (event_id IS NULL AND is_default = 1) OR event_id = ?
            ORDER BY order_index ASC
        ");
        $stmt->execute([$eventId]);
        $questions = $stmt->fetchAll();

        foreach ($questions as &$question) {
            if ($question['options']) {
                $question['options'] = json_decode($question['options'], true);
            }
        }

        Response::success($questions);
    }

    /**
     * Award points to user
     */
    private function awardPoints($userId, $points, $actionType, $description, $eventId = null) {
        $stmt = $this->db->prepare("UPDATE users SET points = points + ? WHERE id = ?");
        $stmt->execute([$points, $userId]);

        $stmt = $this->db->prepare("
            INSERT INTO points_history (user_id, points, action_type, description, event_id)
            VALUES (?, ?, ?, ?, ?)
        ");
        $stmt->execute([$userId, $points, $actionType, $description, $eventId]);
    }

    /**
     * Check and award feedback badge
     */
    private function checkFeedbackBadge($userId) {
        // Count user's feedback
        $stmt = $this->db->prepare("SELECT COUNT(*) as count FROM feedback WHERE user_id = ?");
        $stmt->execute([$userId]);
        $feedbackCount = $stmt->fetch()['count'];

        // Check for feedback badges
        $stmt = $this->db->prepare("
            SELECT * FROM badges 
            WHERE criteria_type = 'feedback_given' 
            AND criteria_value <= ?
            AND id NOT IN (SELECT badge_id FROM user_badges WHERE user_id = ?)
            AND is_active = 1
        ");
        $stmt->execute([$feedbackCount, $userId]);
        $eligibleBadges = $stmt->fetchAll();

        foreach ($eligibleBadges as $badge) {
            $stmt = $this->db->prepare("
                INSERT INTO user_badges (user_id, badge_id) VALUES (?, ?)
            ");
            $stmt->execute([$userId, $badge['id']]);

            if ($badge['points_reward'] > 0) {
                $this->awardPoints($userId, $badge['points_reward'], 'badge', 
                    "Earned badge: {$badge['name']}");
            }

            $this->createNotification(
                $userId,
                NOTIF_BADGE,
                'New Badge Earned!',
                "You've earned the '{$badge['name']}' badge!",
                "/profile/badges",
                ['badge_id' => $badge['id']]
            );
        }
    }

    /**
     * Create notification
     */
    private function createNotification($userId, $type, $title, $message, $link = null, $data = null) {
        $stmt = $this->db->prepare("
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
    }
}

