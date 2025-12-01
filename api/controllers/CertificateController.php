<?php
/**
 * Certificate Controller
 * Campus Event Management System
 */

require_once __DIR__ . '/../utils/CertificateGenerator.php';

class CertificateController {
    private $db;

    public function __construct($db) {
        $this->db = $db;
    }

    /**
     * List certificates (for user or admin)
     */
    public function index() {
        $auth = authenticate();
        $currentUser = $auth->getUser();

        $page = isset($_GET['page']) ? max(1, (int)$_GET['page']) : 1;
        $limit = isset($_GET['limit']) ? min(50, max(1, (int)$_GET['limit'])) : 20;
        $offset = ($page - 1) * $limit;

        $userId = $_GET['user_id'] ?? $currentUser['id'];
        $eventId = $_GET['event_id'] ?? null;

        // Only admins can view other users' certificates
        if ($userId != $currentUser['id'] && !in_array($currentUser['role'], [ROLE_SUPER_ADMIN, ROLE_ORG_ADMIN])) {
            $userId = $currentUser['id'];
        }

        $where = ["c.user_id = ?"];
        $params = [$userId];

        if ($eventId) {
            $where[] = "c.event_id = ?";
            $params[] = $eventId;
        }

        $whereClause = 'WHERE ' . implode(' AND ', $where);

        // Get total count
        $stmt = $this->db->prepare("SELECT COUNT(*) as total FROM certificates c $whereClause");
        $stmt->execute($params);
        $total = $stmt->fetch()['total'];

        // Get certificates
        $stmt = $this->db->prepare("
            SELECT c.*, 
                   e.title as event_title, e.start_date as event_date,
                   u.name as user_name, u.student_id,
                   i.name as issued_by_name
            FROM certificates c
            JOIN events e ON c.event_id = e.id
            JOIN users u ON c.user_id = u.id
            LEFT JOIN users i ON c.issued_by = i.id
            $whereClause
            ORDER BY c.generated_at DESC
            LIMIT ? OFFSET ?
        ");
        $params[] = $limit;
        $params[] = $offset;
        $stmt->execute($params);
        $certificates = $stmt->fetchAll();

        Response::paginated($certificates, [
            'total' => (int)$total,
            'page' => $page,
            'limit' => $limit,
            'total_pages' => ceil($total / $limit)
        ]);
    }

    /**
     * Get single certificate
     */
    public function show($id) {
        $auth = authenticate();
        $currentUser = $auth->getUser();

        $stmt = $this->db->prepare("
            SELECT c.*, 
                   e.title as event_title, e.start_date as event_date, e.location,
                   u.name as user_name, u.student_id,
                   o.name as organization_name
            FROM certificates c
            JOIN events e ON c.event_id = e.id
            JOIN users u ON c.user_id = u.id
            LEFT JOIN organizations o ON e.organization_id = o.id
            WHERE c.id = ? OR c.certificate_number = ?
        ");
        $stmt->execute([$id, $id]);
        $certificate = $stmt->fetch();

        if (!$certificate) {
            Response::notFound('Certificate not found');
        }

        // Check permission
        if ($certificate['user_id'] != $currentUser['id'] && 
            !in_array($currentUser['role'], [ROLE_SUPER_ADMIN, ROLE_ORG_ADMIN])) {
            Response::forbidden();
        }

        Response::success($certificate);
    }

    /**
     * Generate certificate
     * Only Super Admin and Org Admin can generate certificates
     */
    public function generate() {
        // Only super_admin and org_admin can generate certificates
        $auth = requireRole([ROLE_SUPER_ADMIN, ROLE_ORG_ADMIN]);
        $currentUser = $auth->getUser();

        $data = json_decode(file_get_contents('php://input'), true);

        $validator = new Validator($data);
        $validator->required('event_id');

        if ($validator->fails()) {
            Response::validationError($validator->errors());
        }

        // Get event
        $stmt = $this->db->prepare("SELECT * FROM events WHERE id = ?");
        $stmt->execute([$data['event_id']]);
        $event = $stmt->fetch();

        if (!$event) {
            Response::notFound('Event not found');
        }

        // Org admins can only generate certificates for their organization's events
        if ($currentUser['role'] === ROLE_ORG_ADMIN && $event['organization_id']) {
            $stmt = $this->db->prepare("SELECT * FROM organizations WHERE id = ? AND admin_id = ?");
            $stmt->execute([$event['organization_id'], $currentUser['id']]);
            if (!$stmt->fetch()) {
                Response::forbidden('You can only generate certificates for your organization\'s events');
            }
        }

        // Get attendees who don't have certificates yet
        $userIds = $data['user_ids'] ?? null;

        if ($userIds) {
            // Generate for specific users
            $placeholders = implode(',', array_fill(0, count($userIds), '?'));
            $stmt = $this->db->prepare("
                SELECT al.user_id, u.name, u.student_id
                FROM attendance_logs al
                JOIN users u ON al.user_id = u.id
                WHERE al.event_id = ? AND al.user_id IN ($placeholders)
                AND al.user_id NOT IN (SELECT user_id FROM certificates WHERE event_id = ?)
            ");
            $stmt->execute(array_merge([$data['event_id']], $userIds, [$data['event_id']]));
        } else {
            // Generate for all attendees
            $stmt = $this->db->prepare("
                SELECT al.user_id, u.name, u.student_id
                FROM attendance_logs al
                JOIN users u ON al.user_id = u.id
                WHERE al.event_id = ?
                AND al.user_id NOT IN (SELECT user_id FROM certificates WHERE event_id = ?)
            ");
            $stmt->execute([$data['event_id'], $data['event_id']]);
        }

        $attendees = $stmt->fetchAll();

        if (empty($attendees)) {
            Response::error('No eligible attendees found or certificates already generated', 400);
        }

        $generator = new CertificateGenerator();
        $generated = [];

        foreach ($attendees as $attendee) {
            $certificateNumber = $this->generateCertificateNumber($event['id'], $attendee['user_id']);
            
            $certificateUrl = $generator->generate([
                'name' => $attendee['name'],
                'student_id' => $attendee['student_id'],
                'event_title' => $event['title'],
                'event_date' => $event['start_date'],
                'certificate_number' => $certificateNumber
            ], $certificateNumber);

            // Save to database
            $stmt = $this->db->prepare("
                INSERT INTO certificates (event_id, user_id, certificate_number, certificate_url, template_used, issued_by)
                VALUES (?, ?, ?, ?, ?, ?)
            ");
            $stmt->execute([
                $event['id'],
                $attendee['user_id'],
                $certificateNumber,
                $certificateUrl,
                $data['template'] ?? 'default',
                $currentUser['id']
            ]);

            // Notify user
            $this->createNotification(
                $attendee['user_id'],
                NOTIF_CERTIFICATE,
                'Certificate Available',
                "Your certificate for '{$event['title']}' is now available for download.",
                "/certificates",
                ['event_id' => $event['id'], 'certificate_number' => $certificateNumber]
            );

            $generated[] = [
                'user_id' => $attendee['user_id'],
                'name' => $attendee['name'],
                'certificate_number' => $certificateNumber
            ];
        }

        Response::success([
            'generated_count' => count($generated),
            'certificates' => $generated
        ], 'Certificates generated successfully');
    }

    /**
     * Download certificate
     */
    public function download($id) {
        $auth = authenticate();
        $currentUser = $auth->getUser();

        $stmt = $this->db->prepare("SELECT * FROM certificates WHERE id = ? OR certificate_number = ?");
        $stmt->execute([$id, $id]);
        $certificate = $stmt->fetch();

        if (!$certificate) {
            Response::notFound('Certificate not found');
        }

        if ($certificate['user_id'] != $currentUser['id'] && 
            !in_array($currentUser['role'], [ROLE_SUPER_ADMIN, ROLE_ORG_ADMIN])) {
            Response::forbidden();
        }

        // Update downloaded_at
        $stmt = $this->db->prepare("UPDATE certificates SET downloaded_at = NOW() WHERE id = ?");
        $stmt->execute([$certificate['id']]);

        Response::success([
            'download_url' => $certificate['certificate_url'],
            'certificate_number' => $certificate['certificate_number']
        ]);
    }

    /**
     * Generate unique certificate number
     */
    private function generateCertificateNumber($eventId, $userId) {
        $prefix = 'CERT';
        $year = date('Y');
        $random = strtoupper(substr(uniqid(), -6));
        return "{$prefix}-{$year}-{$eventId}-{$userId}-{$random}";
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

