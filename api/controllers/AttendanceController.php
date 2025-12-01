<?php
/**
 * Attendance Controller
 * Campus Event Management System
 */

class AttendanceController {
    private $db;

    public function __construct($db) {
        $this->db = $db;
    }

    /**
     * Scan QR code for attendance
     */
    public function scan() {
        $auth = authenticate();
        $currentUser = $auth->getUser();

        $data = json_decode(file_get_contents('php://input'), true);

        if (empty($data['qr_data'])) {
            Response::error('QR code data is required', 400);
        }

        // Find event by QR code data
        $stmt = $this->db->prepare("
            SELECT * FROM events WHERE qr_code_data = ? AND status IN ('approved', 'ongoing')
        ");
        $stmt->execute([$data['qr_data']]);
        $event = $stmt->fetch();

        if (!$event) {
            Response::error('Invalid QR code or event not active', 400);
        }

        // Check if event is currently happening (with some buffer time)
        $now = new DateTime();
        $startDate = new DateTime($event['start_date']);
        $endDate = new DateTime($event['end_date']);
        
        // Allow check-in 30 minutes before start
        $startDate->modify('-30 minutes');
        // Allow check-in up to 2 hours after end
        $endDate->modify('+2 hours');

        if ($now < $startDate || $now > $endDate) {
            Response::error('Event attendance is not available at this time', 400);
        }

        // Check if user is registered
        $stmt = $this->db->prepare("
            SELECT * FROM event_registrations 
            WHERE event_id = ? AND user_id = ? AND status NOT IN ('cancelled')
        ");
        $stmt->execute([$event['id'], $currentUser['id']]);
        $registration = $stmt->fetch();

        if (!$registration) {
            Response::error('You are not registered for this event', 400);
        }

        // Check if already checked in
        $stmt = $this->db->prepare("
            SELECT * FROM attendance_logs WHERE event_id = ? AND user_id = ?
        ");
        $stmt->execute([$event['id'], $currentUser['id']]);
        $existingAttendance = $stmt->fetch();

        if ($existingAttendance) {
            Response::error('You have already checked in for this event', 409);
        }

        // Record attendance
        $stmt = $this->db->prepare("
            INSERT INTO attendance_logs (event_id, user_id, check_in_time, qr_scanned_at, verification_method, device_info)
            VALUES (?, ?, NOW(), NOW(), 'qr_scan', ?)
        ");
        $stmt->execute([
            $event['id'],
            $currentUser['id'],
            $data['device_info'] ?? null
        ]);

        // Update registration status
        $stmt = $this->db->prepare("
            UPDATE event_registrations SET status = 'attended', attended_at = NOW()
            WHERE event_id = ? AND user_id = ?
        ");
        $stmt->execute([$event['id'], $currentUser['id']]);

        // Award points
        $this->awardPoints($currentUser['id'], $event['points_reward'] ?? POINTS_ATTENDANCE, 'attendance', 
            "Attended: {$event['title']}", $event['id']);

        // Check for badge eligibility
        $this->checkAndAwardBadges($currentUser['id'], $event['id']);

        // Create notification
        $this->createNotification(
            $currentUser['id'],
            NOTIF_EVENT,
            'Attendance Recorded',
            "Your attendance for '{$event['title']}' has been recorded. You earned {$event['points_reward']} points!",
            "/events/{$event['id']}",
            ['event_id' => $event['id'], 'points' => $event['points_reward']]
        );

        Response::success([
            'event' => [
                'id' => $event['id'],
                'title' => $event['title'],
                'points_awarded' => $event['points_reward']
            ],
            'check_in_time' => date('Y-m-d H:i:s')
        ], 'Attendance recorded successfully');
    }

    /**
     * Manual check-in by admin
     */
    public function manualCheckIn() {
        $auth = requireRole([ROLE_SUPER_ADMIN, ROLE_ORG_ADMIN, ROLE_FACULTY]);
        $currentUser = $auth->getUser();

        $data = json_decode(file_get_contents('php://input'), true);

        $validator = new Validator($data);
        $validator->required('event_id')->required('user_id');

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

        // Check permission for faculty
        if ($currentUser['role'] === ROLE_FACULTY && $event['created_by'] != $currentUser['id']) {
            Response::forbidden();
        }

        // Verify user exists
        $stmt = $this->db->prepare("SELECT id, name FROM users WHERE id = ?");
        $stmt->execute([$data['user_id']]);
        $user = $stmt->fetch();

        if (!$user) {
            Response::notFound('User not found');
        }

        // Check if already checked in
        $stmt = $this->db->prepare("
            SELECT * FROM attendance_logs WHERE event_id = ? AND user_id = ?
        ");
        $stmt->execute([$data['event_id'], $data['user_id']]);
        
        if ($stmt->fetch()) {
            Response::error('User already checked in', 409);
        }

        // Record attendance
        $stmt = $this->db->prepare("
            INSERT INTO attendance_logs (event_id, user_id, check_in_time, qr_scanned_at, verified_by, verification_method, notes)
            VALUES (?, ?, NOW(), NOW(), ?, 'manual', ?)
        ");
        $stmt->execute([
            $data['event_id'],
            $data['user_id'],
            $currentUser['id'],
            $data['notes'] ?? null
        ]);

        // Update registration status if registered
        $stmt = $this->db->prepare("
            UPDATE event_registrations SET status = 'attended', attended_at = NOW()
            WHERE event_id = ? AND user_id = ?
        ");
        $stmt->execute([$data['event_id'], $data['user_id']]);

        // Award points
        $this->awardPoints($data['user_id'], $event['points_reward'] ?? POINTS_ATTENDANCE, 'attendance',
            "Attended: {$event['title']}", $event['id']);

        // Check for badge eligibility
        $this->checkAndAwardBadges($data['user_id'], $event['id']);

        // Create notification for user
        $this->createNotification(
            $data['user_id'],
            NOTIF_EVENT,
            'Attendance Recorded',
            "Your attendance for '{$event['title']}' has been manually recorded.",
            "/events/{$event['id']}",
            ['event_id' => $event['id']]
        );

        Response::success(null, 'Attendance recorded successfully');
    }

    /**
     * Verify attendance (for debugging/checking)
     */
    public function verify() {
        $eventId = $_GET['event_id'] ?? null;
        $userId = $_GET['user_id'] ?? null;

        if (!$eventId || !$userId) {
            Response::error('Event ID and User ID are required', 400);
        }

        $stmt = $this->db->prepare("
            SELECT al.*, e.title as event_title, u.name as user_name
            FROM attendance_logs al
            JOIN events e ON al.event_id = e.id
            JOIN users u ON al.user_id = u.id
            WHERE al.event_id = ? AND al.user_id = ?
        ");
        $stmt->execute([$eventId, $userId]);
        $attendance = $stmt->fetch();

        if (!$attendance) {
            Response::success(['verified' => false], 'No attendance record found');
        }

        Response::success([
            'verified' => true,
            'attendance' => $attendance
        ]);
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
     * Check and award badges
     */
    private function checkAndAwardBadges($userId, $eventId) {
        // Get user's attendance count
        $stmt = $this->db->prepare("SELECT COUNT(*) as count FROM attendance_logs WHERE user_id = ?");
        $stmt->execute([$userId]);
        $attendanceCount = $stmt->fetch()['count'];

        // Get user's current points
        $stmt = $this->db->prepare("SELECT points FROM users WHERE id = ?");
        $stmt->execute([$userId]);
        $userPoints = $stmt->fetch()['points'];

        // Check for eligible badges
        $stmt = $this->db->prepare("
            SELECT b.* FROM badges b
            WHERE b.is_active = 1
            AND b.id NOT IN (SELECT badge_id FROM user_badges WHERE user_id = ?)
            AND (
                (b.criteria_type = 'first_event' AND ? >= b.criteria_value)
                OR (b.criteria_type = 'events_attended' AND ? >= b.criteria_value)
                OR (b.criteria_type = 'points_earned' AND ? >= b.criteria_value)
            )
        ");
        $stmt->execute([$userId, $attendanceCount, $attendanceCount, $userPoints]);
        $eligibleBadges = $stmt->fetchAll();

        foreach ($eligibleBadges as $badge) {
            // Award badge
            $stmt = $this->db->prepare("
                INSERT INTO user_badges (user_id, badge_id, event_id) VALUES (?, ?, ?)
            ");
            $stmt->execute([$userId, $badge['id'], $eventId]);

            // Award bonus points for badge
            if ($badge['points_reward'] > 0) {
                $this->awardPoints($userId, $badge['points_reward'], 'badge', 
                    "Earned badge: {$badge['name']}", $eventId);
            }

            // Notify user
            $this->createNotification(
                $userId,
                NOTIF_BADGE,
                'New Badge Earned!',
                "Congratulations! You've earned the '{$badge['name']}' badge!",
                "/profile/badges",
                ['badge_id' => $badge['id'], 'badge_name' => $badge['name']]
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

