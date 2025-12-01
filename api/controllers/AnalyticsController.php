<?php
/**
 * Analytics Controller
 * Campus Event Management System
 */

class AnalyticsController {
    private $db;

    public function __construct($db) {
        $this->db = $db;
    }

    /**
     * Get overview statistics
     */
    public function overview() {
        $auth = requireRole([ROLE_SUPER_ADMIN, ROLE_ORG_ADMIN, ROLE_FACULTY]);
        $currentUser = $auth->getUser();

        $dateFrom = $_GET['from'] ?? date('Y-m-01');
        $dateTo = $_GET['to'] ?? date('Y-m-d');

        // Total counts
        $stats = [];

        // Total events
        $stmt = $this->db->prepare("SELECT COUNT(*) as count FROM events WHERE created_at BETWEEN ? AND ?");
        $stmt->execute([$dateFrom, $dateTo . ' 23:59:59']);
        $stats['total_events'] = (int)$stmt->fetch()['count'];

        // Total users
        $stmt = $this->db->prepare("SELECT COUNT(*) as count FROM users WHERE is_active = 1");
        $stmt->execute();
        $stats['total_users'] = (int)$stmt->fetch()['count'];

        // Total registrations
        $stmt = $this->db->prepare("
            SELECT COUNT(*) as count FROM event_registrations 
            WHERE registered_at BETWEEN ? AND ?
        ");
        $stmt->execute([$dateFrom, $dateTo . ' 23:59:59']);
        $stats['total_registrations'] = (int)$stmt->fetch()['count'];

        // Total attendance
        $stmt = $this->db->prepare("
            SELECT COUNT(*) as count FROM attendance_logs 
            WHERE qr_scanned_at BETWEEN ? AND ?
        ");
        $stmt->execute([$dateFrom, $dateTo . ' 23:59:59']);
        $stats['total_attendance'] = (int)$stmt->fetch()['count'];

        // Events by status
        $stmt = $this->db->prepare("
            SELECT status, COUNT(*) as count 
            FROM events 
            GROUP BY status
        ");
        $stmt->execute();
        $stats['events_by_status'] = $stmt->fetchAll();

        // Attendance rate
        if ($stats['total_registrations'] > 0) {
            $stats['attendance_rate'] = round(($stats['total_attendance'] / $stats['total_registrations']) * 100, 1);
        } else {
            $stats['attendance_rate'] = 0;
        }

        // Average feedback rating
        $stmt = $this->db->prepare("SELECT AVG(overall_rating) as avg FROM feedback");
        $stmt->execute();
        $stats['average_rating'] = round($stmt->fetch()['avg'] ?? 0, 2);

        // Recent activity
        $stmt = $this->db->prepare("
            SELECT action, COUNT(*) as count, DATE(created_at) as date
            FROM activity_logs
            WHERE created_at BETWEEN ? AND ?
            GROUP BY action, DATE(created_at)
            ORDER BY date DESC
            LIMIT 30
        ");
        $stmt->execute([$dateFrom, $dateTo . ' 23:59:59']);
        $stats['recent_activity'] = $stmt->fetchAll();

        // Top events by registration
        $stmt = $this->db->prepare("
            SELECT e.id, e.title, e.start_date, COUNT(er.id) as registration_count
            FROM events e
            LEFT JOIN event_registrations er ON e.id = er.event_id AND er.status != 'cancelled'
            WHERE e.start_date BETWEEN ? AND ?
            GROUP BY e.id
            ORDER BY registration_count DESC
            LIMIT 5
        ");
        $stmt->execute([$dateFrom, $dateTo . ' 23:59:59']);
        $stats['top_events'] = $stmt->fetchAll();

        Response::success($stats);
    }

    /**
     * Get events analytics
     */
    public function events() {
        $auth = requireRole([ROLE_SUPER_ADMIN, ROLE_ORG_ADMIN, ROLE_FACULTY]);

        $dateFrom = $_GET['from'] ?? date('Y-01-01');
        $dateTo = $_GET['to'] ?? date('Y-m-d');

        // Events over time
        $stmt = $this->db->prepare("
            SELECT DATE_FORMAT(start_date, '%Y-%m') as month, COUNT(*) as count
            FROM events
            WHERE start_date BETWEEN ? AND ?
            GROUP BY DATE_FORMAT(start_date, '%Y-%m')
            ORDER BY month ASC
        ");
        $stmt->execute([$dateFrom, $dateTo . ' 23:59:59']);
        $eventsOverTime = $stmt->fetchAll();

        // Events by category
        $stmt = $this->db->prepare("
            SELECT c.name, c.color, COUNT(e.id) as count
            FROM event_categories c
            LEFT JOIN events e ON c.id = e.category_id AND e.start_date BETWEEN ? AND ?
            GROUP BY c.id
            ORDER BY count DESC
        ");
        $stmt->execute([$dateFrom, $dateTo . ' 23:59:59']);
        $eventsByCategory = $stmt->fetchAll();

        // Events by organization
        $stmt = $this->db->prepare("
            SELECT o.name, COUNT(e.id) as count
            FROM organizations o
            LEFT JOIN events e ON o.id = e.organization_id AND e.start_date BETWEEN ? AND ?
            GROUP BY o.id
            ORDER BY count DESC
            LIMIT 10
        ");
        $stmt->execute([$dateFrom, $dateTo . ' 23:59:59']);
        $eventsByOrg = $stmt->fetchAll();

        // Event performance metrics
        $stmt = $this->db->prepare("
            SELECT 
                e.id, e.title, e.start_date, e.max_participants,
                COUNT(DISTINCT er.id) as registrations,
                COUNT(DISTINCT al.id) as attendance,
                AVG(f.overall_rating) as avg_rating,
                COUNT(DISTINCT f.id) as feedback_count
            FROM events e
            LEFT JOIN event_registrations er ON e.id = er.event_id AND er.status != 'cancelled'
            LEFT JOIN attendance_logs al ON e.id = al.event_id
            LEFT JOIN feedback f ON e.id = f.event_id
            WHERE e.start_date BETWEEN ? AND ?
            GROUP BY e.id
            ORDER BY e.start_date DESC
            LIMIT 20
        ");
        $stmt->execute([$dateFrom, $dateTo . ' 23:59:59']);
        $eventMetrics = $stmt->fetchAll();

        Response::success([
            'events_over_time' => $eventsOverTime,
            'events_by_category' => $eventsByCategory,
            'events_by_organization' => $eventsByOrg,
            'event_metrics' => $eventMetrics
        ]);
    }

    /**
     * Get users analytics
     */
    public function users() {
        $auth = requireRole([ROLE_SUPER_ADMIN, ROLE_ORG_ADMIN]);

        // Users by role
        $stmt = $this->db->prepare("
            SELECT role, COUNT(*) as count
            FROM users
            WHERE is_active = 1
            GROUP BY role
        ");
        $stmt->execute();
        $usersByRole = $stmt->fetchAll();

        // New users over time
        $stmt = $this->db->prepare("
            SELECT DATE_FORMAT(created_at, '%Y-%m') as month, COUNT(*) as count
            FROM users
            WHERE created_at >= DATE_SUB(NOW(), INTERVAL 12 MONTH)
            GROUP BY DATE_FORMAT(created_at, '%Y-%m')
            ORDER BY month ASC
        ");
        $stmt->execute();
        $newUsersOverTime = $stmt->fetchAll();

        // Most active users
        $stmt = $this->db->prepare("
            SELECT u.id, u.name, u.avatar, u.points,
                   COUNT(DISTINCT al.id) as events_attended,
                   COUNT(DISTINCT f.id) as feedback_given
            FROM users u
            LEFT JOIN attendance_logs al ON u.id = al.user_id
            LEFT JOIN feedback f ON u.id = f.user_id
            WHERE u.is_active = 1
            GROUP BY u.id
            ORDER BY events_attended DESC
            LIMIT 10
        ");
        $stmt->execute();
        $activeUsers = $stmt->fetchAll();

        // Users by department
        $stmt = $this->db->prepare("
            SELECT COALESCE(department, 'Not specified') as department, COUNT(*) as count
            FROM users
            WHERE is_active = 1
            GROUP BY department
            ORDER BY count DESC
        ");
        $stmt->execute();
        $usersByDept = $stmt->fetchAll();

        Response::success([
            'users_by_role' => $usersByRole,
            'new_users_over_time' => $newUsersOverTime,
            'most_active_users' => $activeUsers,
            'users_by_department' => $usersByDept
        ]);
    }

    /**
     * Get attendance analytics
     */
    public function attendance() {
        $auth = requireRole([ROLE_SUPER_ADMIN, ROLE_ORG_ADMIN, ROLE_FACULTY]);

        $dateFrom = $_GET['from'] ?? date('Y-01-01');
        $dateTo = $_GET['to'] ?? date('Y-m-d');

        // Attendance over time
        $stmt = $this->db->prepare("
            SELECT DATE_FORMAT(qr_scanned_at, '%Y-%m') as month, COUNT(*) as count
            FROM attendance_logs
            WHERE qr_scanned_at BETWEEN ? AND ?
            GROUP BY DATE_FORMAT(qr_scanned_at, '%Y-%m')
            ORDER BY month ASC
        ");
        $stmt->execute([$dateFrom, $dateTo . ' 23:59:59']);
        $attendanceOverTime = $stmt->fetchAll();

        // Attendance rate by event
        $stmt = $this->db->prepare("
            SELECT e.title,
                   COUNT(DISTINCT er.user_id) as registered,
                   COUNT(DISTINCT al.user_id) as attended,
                   ROUND(COUNT(DISTINCT al.user_id) / NULLIF(COUNT(DISTINCT er.user_id), 0) * 100, 1) as rate
            FROM events e
            LEFT JOIN event_registrations er ON e.id = er.event_id AND er.status != 'cancelled'
            LEFT JOIN attendance_logs al ON e.id = al.event_id
            WHERE e.start_date BETWEEN ? AND ?
            GROUP BY e.id
            HAVING registered > 0
            ORDER BY rate DESC
            LIMIT 10
        ");
        $stmt->execute([$dateFrom, $dateTo . ' 23:59:59']);
        $attendanceByEvent = $stmt->fetchAll();

        // Verification methods
        $stmt = $this->db->prepare("
            SELECT verification_method, COUNT(*) as count
            FROM attendance_logs
            WHERE qr_scanned_at BETWEEN ? AND ?
            GROUP BY verification_method
        ");
        $stmt->execute([$dateFrom, $dateTo . ' 23:59:59']);
        $verificationMethods = $stmt->fetchAll();

        // Check-in times distribution
        $stmt = $this->db->prepare("
            SELECT HOUR(qr_scanned_at) as hour, COUNT(*) as count
            FROM attendance_logs
            WHERE qr_scanned_at BETWEEN ? AND ?
            GROUP BY HOUR(qr_scanned_at)
            ORDER BY hour ASC
        ");
        $stmt->execute([$dateFrom, $dateTo . ' 23:59:59']);
        $checkInTimes = $stmt->fetchAll();

        Response::success([
            'attendance_over_time' => $attendanceOverTime,
            'attendance_by_event' => $attendanceByEvent,
            'verification_methods' => $verificationMethods,
            'check_in_times' => $checkInTimes
        ]);
    }

    /**
     * Get feedback analytics
     */
    public function feedback() {
        $auth = requireRole([ROLE_SUPER_ADMIN, ROLE_ORG_ADMIN, ROLE_FACULTY]);

        // Rating distribution
        $stmt = $this->db->prepare("
            SELECT overall_rating as rating, COUNT(*) as count
            FROM feedback
            GROUP BY overall_rating
            ORDER BY rating DESC
        ");
        $stmt->execute();
        $ratingDistribution = $stmt->fetchAll();

        // Average rating over time
        $stmt = $this->db->prepare("
            SELECT DATE_FORMAT(created_at, '%Y-%m') as month, 
                   AVG(overall_rating) as avg_rating,
                   COUNT(*) as feedback_count
            FROM feedback
            WHERE created_at >= DATE_SUB(NOW(), INTERVAL 12 MONTH)
            GROUP BY DATE_FORMAT(created_at, '%Y-%m')
            ORDER BY month ASC
        ");
        $stmt->execute();
        $ratingOverTime = $stmt->fetchAll();

        // Top rated events
        $stmt = $this->db->prepare("
            SELECT e.id, e.title, AVG(f.overall_rating) as avg_rating, COUNT(f.id) as feedback_count
            FROM events e
            JOIN feedback f ON e.id = f.event_id
            GROUP BY e.id
            HAVING feedback_count >= 3
            ORDER BY avg_rating DESC
            LIMIT 10
        ");
        $stmt->execute();
        $topRatedEvents = $stmt->fetchAll();

        // Feedback rate (feedback given vs attendance)
        $stmt = $this->db->prepare("
            SELECT 
                COUNT(DISTINCT al.id) as total_attendance,
                COUNT(DISTINCT f.id) as total_feedback,
                ROUND(COUNT(DISTINCT f.id) / NULLIF(COUNT(DISTINCT al.id), 0) * 100, 1) as feedback_rate
            FROM attendance_logs al
            LEFT JOIN feedback f ON al.event_id = f.event_id AND al.user_id = f.user_id
        ");
        $stmt->execute();
        $feedbackRate = $stmt->fetch();

        Response::success([
            'rating_distribution' => $ratingDistribution,
            'rating_over_time' => $ratingOverTime,
            'top_rated_events' => $topRatedEvents,
            'feedback_rate' => $feedbackRate
        ]);
    }

    /**
     * Export analytics data
     */
    public function export() {
        $auth = requireRole([ROLE_SUPER_ADMIN, ROLE_ORG_ADMIN]);

        $type = $_GET['type'] ?? 'events';
        $format = $_GET['format'] ?? 'csv';
        $dateFrom = $_GET['from'] ?? date('Y-01-01');
        $dateTo = $_GET['to'] ?? date('Y-m-d');

        switch ($type) {
            case 'events':
                $stmt = $this->db->prepare("
                    SELECT e.id, e.title, e.start_date, e.end_date, e.location, e.status,
                           o.name as organization, c.name as category,
                           COUNT(DISTINCT er.id) as registrations,
                           COUNT(DISTINCT al.id) as attendance
                    FROM events e
                    LEFT JOIN organizations o ON e.organization_id = o.id
                    LEFT JOIN event_categories c ON e.category_id = c.id
                    LEFT JOIN event_registrations er ON e.id = er.event_id
                    LEFT JOIN attendance_logs al ON e.id = al.event_id
                    WHERE e.start_date BETWEEN ? AND ?
                    GROUP BY e.id
                ");
                $stmt->execute([$dateFrom, $dateTo . ' 23:59:59']);
                break;

            case 'attendance':
                $stmt = $this->db->prepare("
                    SELECT e.title as event, u.name as participant, u.student_id,
                           al.qr_scanned_at as check_in_time, al.verification_method
                    FROM attendance_logs al
                    JOIN events e ON al.event_id = e.id
                    JOIN users u ON al.user_id = u.id
                    WHERE al.qr_scanned_at BETWEEN ? AND ?
                ");
                $stmt->execute([$dateFrom, $dateTo . ' 23:59:59']);
                break;

            default:
                Response::error('Invalid export type', 400);
        }

        $data = $stmt->fetchAll();

        if ($format === 'json') {
            Response::success($data);
        } else {
            // CSV output would be handled differently
            Response::success(['data' => $data, 'format' => 'csv']);
        }
    }
}

