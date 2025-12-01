<?php
/**
 * Event Controller
 * Campus Event Management System
 */

require_once __DIR__ . '/../utils/QRGenerator.php';

class EventController {
    private $db;

    public function __construct($db) {
        $this->db = $db;
    }

    /**
     * List all events
     */
    public function index() {
        $auth = new AuthMiddleware();
        $auth->optionalAuth();
        $currentUser = $auth->getUser();

        $page = isset($_GET['page']) ? max(1, (int)$_GET['page']) : 1;
        $limit = isset($_GET['limit']) ? min(50, max(1, (int)$_GET['limit'])) : 12;
        $offset = ($page - 1) * $limit;

        $search = $_GET['search'] ?? '';
        $status = $_GET['status'] ?? '';
        $category = $_GET['category'] ?? '';
        $organization = $_GET['organization'] ?? '';
        $upcoming = isset($_GET['upcoming']);
        $myEvents = isset($_GET['my_events']);

        $where = [];
        $params = [];

        // Only show public events for non-authenticated users
        if (!$currentUser) {
            $where[] = "e.is_public = 1";
            $where[] = "e.status = 'approved'";
        } elseif ($status) {
            // Filter by specific status if provided
            $where[] = "e.status = ?";
            $params[] = $status;
        } elseif ($currentUser['role'] === ROLE_STUDENT) {
            // Students only see approved, ongoing, or completed events
            $where[] = "e.status IN ('approved', 'ongoing', 'completed')";
        }
        // Admins and faculty can see all statuses if no filter specified

        if ($search) {
            $where[] = "(e.title LIKE ? OR e.description LIKE ? OR e.location LIKE ?)";
            $searchTerm = "%$search%";
            $params = array_merge($params, [$searchTerm, $searchTerm, $searchTerm]);
        }

        if ($category) {
            $where[] = "e.category_id = ?";
            $params[] = $category;
        }

        if ($organization) {
            $where[] = "e.organization_id = ?";
            $params[] = $organization;
        }

        if ($upcoming) {
            $where[] = "e.start_date >= NOW()";
        }

        if ($myEvents && $currentUser) {
            $where[] = "e.created_by = ?";
            $params[] = $currentUser['id'];
        }

        $whereClause = $where ? 'WHERE ' . implode(' AND ', $where) : '';

        // Get total count
        $stmt = $this->db->prepare("
            SELECT COUNT(*) as total 
            FROM events e 
            $whereClause
        ");
        $stmt->execute($params);
        $total = $stmt->fetch()['total'];

        // Get events
        $stmt = $this->db->prepare("
            SELECT e.*, 
                   o.name as organization_name, o.logo as organization_logo,
                   c.name as category_name, c.color as category_color, c.icon as category_icon,
                   u.name as creator_name,
                   (SELECT COUNT(*) FROM event_registrations er WHERE er.event_id = e.id AND er.status != 'cancelled') as registration_count
            FROM events e
            LEFT JOIN organizations o ON e.organization_id = o.id
            LEFT JOIN event_categories c ON e.category_id = c.id
            LEFT JOIN users u ON e.created_by = u.id
            $whereClause
            ORDER BY e.start_date DESC
            LIMIT ? OFFSET ?
        ");
        $params[] = $limit;
        $params[] = $offset;
        $stmt->execute($params);
        $events = $stmt->fetchAll();

        // Add registration status for authenticated users
        if ($currentUser) {
            $eventIds = array_column($events, 'id');
            if ($eventIds) {
                $placeholders = implode(',', array_fill(0, count($eventIds), '?'));
                $stmt = $this->db->prepare("
                    SELECT event_id, status FROM event_registrations 
                    WHERE user_id = ? AND event_id IN ($placeholders)
                ");
                $stmt->execute(array_merge([$currentUser['id']], $eventIds));
                $registrations = [];
                while ($row = $stmt->fetch()) {
                    $registrations[$row['event_id']] = $row['status'];
                }
                foreach ($events as &$event) {
                    $event['user_registration_status'] = $registrations[$event['id']] ?? null;
                }
            }
        }

        Response::paginated($events, [
            'total' => (int)$total,
            'page' => $page,
            'limit' => $limit,
            'total_pages' => ceil($total / $limit)
        ]);
    }

    /**
     * Get single event
     */
    public function show($id) {
        $auth = new AuthMiddleware();
        $auth->optionalAuth();
        $currentUser = $auth->getUser();

        $stmt = $this->db->prepare("
            SELECT e.*, 
                   o.name as organization_name, o.logo as organization_logo, o.description as organization_description,
                   c.name as category_name, c.color as category_color, c.icon as category_icon,
                   u.name as creator_name, u.avatar as creator_avatar,
                   (SELECT COUNT(*) FROM event_registrations er WHERE er.event_id = e.id AND er.status != 'cancelled') as registration_count,
                   (SELECT COUNT(*) FROM attendance_logs al WHERE al.event_id = e.id) as attendance_count,
                   (SELECT AVG(overall_rating) FROM feedback f WHERE f.event_id = e.id) as average_rating,
                   (SELECT COUNT(*) FROM feedback f WHERE f.event_id = e.id) as feedback_count
            FROM events e
            LEFT JOIN organizations o ON e.organization_id = o.id
            LEFT JOIN event_categories c ON e.category_id = c.id
            LEFT JOIN users u ON e.created_by = u.id
            WHERE e.id = ?
        ");
        $stmt->execute([$id]);
        $event = $stmt->fetch();

        if (!$event) {
            Response::notFound('Event not found');
        }

        // Check if user can view this event
        if (!$event['is_public'] && (!$currentUser || ($currentUser['role'] === ROLE_STUDENT && $event['status'] !== 'approved'))) {
            Response::forbidden();
        }

        // Get user's registration status if authenticated
        if ($currentUser) {
            $stmt = $this->db->prepare("
                SELECT status, registered_at FROM event_registrations 
                WHERE event_id = ? AND user_id = ?
            ");
            $stmt->execute([$id, $currentUser['id']]);
            $registration = $stmt->fetch();
            $event['user_registration'] = $registration ?: null;

            // Check if user has attended
            $stmt = $this->db->prepare("
                SELECT * FROM attendance_logs WHERE event_id = ? AND user_id = ?
            ");
            $stmt->execute([$id, $currentUser['id']]);
            $event['user_attendance'] = $stmt->fetch() ?: null;

            // Check if user has given feedback
            $stmt = $this->db->prepare("
                SELECT id FROM feedback WHERE event_id = ? AND user_id = ?
            ");
            $stmt->execute([$id, $currentUser['id']]);
            $event['user_has_feedback'] = (bool)$stmt->fetch();
        }

        Response::success($event);
    }

    /**
     * Create new event
     */
    public function create() {
        try {
            error_log("EventController::create() called");
            
            $auth = requireRole([ROLE_SUPER_ADMIN, ROLE_ORG_ADMIN, ROLE_FACULTY]);
            $currentUser = $auth->getUser();
            
            error_log("User authenticated: " . json_encode($currentUser));

            $rawInput = file_get_contents('php://input');
            error_log("Raw input: " . $rawInput);
            
            $data = json_decode($rawInput, true);
            
            if (!$data) {
                error_log("JSON decode failed");
                Response::error('Invalid JSON data', 400);
            }
            
            error_log("Parsed data keys: " . implode(', ', array_keys($data)));

            $validator = new Validator($data);
            $validator->required('title')->minLength('title', 3)->maxLength('title', 200)
                      ->required('description')
                      ->required('start_date')
                      ->required('end_date')
                      ->required('location');

            if ($validator->fails()) {
                Response::validationError($validator->errors());
            }

            // Convert datetime-local format to MySQL format
            $startDateStr = str_replace('T', ' ', $data['start_date']);
            $endDateStr = str_replace('T', ' ', $data['end_date']);
            
            // Validate dates
            $startDate = new DateTime($startDateStr);
            $endDate = new DateTime($endDateStr);
            
            if ($endDate <= $startDate) {
                Response::error('End date must be after start date', 400);
            }

            // Determine initial status based on role
            // Super Admin & Org Admin: Events are auto-approved
            // Faculty: Events need admin approval (pending)
            // Students: Cannot create events (blocked by requireRole above)
            $status = EVENT_PENDING;
            $needsApproval = true;
            
            if ($currentUser['role'] === ROLE_SUPER_ADMIN) {
                $status = $data['status'] ?? EVENT_APPROVED;
                $needsApproval = false;
            } elseif ($currentUser['role'] === ROLE_ORG_ADMIN) {
                $status = EVENT_APPROVED;
                $needsApproval = false;
            }
            // Faculty remains EVENT_PENDING and needsApproval = true

            // Generate unique QR code data
            $qrCodeData = uniqid('event_', true);

            $stmt = $this->db->prepare("
                INSERT INTO events (
                    title, description, organization_id, category_id, created_by, location, venue_details,
                    start_date, end_date, registration_deadline, max_participants, image, qr_code_data,
                    status, points_reward, requires_approval, is_public, allow_waitlist
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            ");

            // Convert registration deadline if present
            $registrationDeadline = null;
            if (!empty($data['registration_deadline'])) {
                $registrationDeadline = str_replace('T', ' ', $data['registration_deadline']);
            }
            
            // Prepare values - convert booleans to integers for MySQL
            $values = [
                $data['title'],
                $data['description'],
                !empty($data['organization_id']) ? (int)$data['organization_id'] : null,
                !empty($data['category_id']) ? (int)$data['category_id'] : null,
                (int)$currentUser['id'],
                $data['location'],
                $data['venue_details'] ?? null,
                $startDate->format('Y-m-d H:i:s'),
                $endDate->format('Y-m-d H:i:s'),
                $registrationDeadline,
                !empty($data['max_participants']) ? (int)$data['max_participants'] : null,
                !empty($data['image']) ? $data['image'] : null,
                $qrCodeData,
                $status,
                (int)($data['points_reward'] ?? POINTS_ATTENDANCE),
                isset($data['requires_approval']) ? ($data['requires_approval'] ? 1 : 0) : 1,
                isset($data['is_public']) ? ($data['is_public'] ? 1 : 0) : 1,
                isset($data['allow_waitlist']) ? ($data['allow_waitlist'] ? 1 : 0) : 1
            ];
            
            error_log("Executing INSERT with " . count($values) . " values");
            $stmt->execute($values);
            error_log("INSERT executed successfully");

            $eventId = $this->db->lastInsertId();
            error_log("Event created with ID: " . $eventId);

            // Generate QR code image (with error handling)
            try {
                $qrGenerator = new QRGenerator();
                $qrCodePath = $qrGenerator->generate($qrCodeData, "event_$eventId");
                
                // Update event with QR code path
                $stmt = $this->db->prepare("UPDATE events SET qr_code = ? WHERE id = ?");
                $stmt->execute([$qrCodePath, $eventId]);
            } catch (Exception $qrError) {
                // QR code generation failed, but event was created
                error_log("QR code generation failed: " . $qrError->getMessage());
            }

            // Log activity (with error handling)
            try {
                $this->logActivity($currentUser['id'], 'create_event', 'event', $eventId);
            } catch (Exception $logError) {
                // Activity logging failed, but event was created
                error_log("Activity logging failed: " . $logError->getMessage());
            }

            // If event needs approval, notify super admins
            if ($needsApproval) {
                try {
                    $stmt = $this->db->prepare("SELECT id FROM users WHERE role = ? AND is_active = 1");
                    $stmt->execute([ROLE_SUPER_ADMIN]);
                    $admins = $stmt->fetchAll(PDO::FETCH_ASSOC);
                    
                    foreach ($admins as $admin) {
                        $this->createNotification(
                            $admin['id'],
                            NOTIF_EVENT,
                            'New Event Pending Approval',
                            "'{$data['title']}' created by {$currentUser['name']} requires your approval.",
                            "/admin/events/pending",
                            ['event_id' => $eventId, 'creator_id' => $currentUser['id']]
                        );
                    }
                } catch (Exception $notifError) {
                    error_log("Notification failed: " . $notifError->getMessage());
                }
            }

            // Get created event
            $stmt = $this->db->prepare("
                SELECT e.*, o.name as organization_name, c.name as category_name
                FROM events e
                LEFT JOIN organizations o ON e.organization_id = o.id
                LEFT JOIN event_categories c ON e.category_id = c.id
                WHERE e.id = ?
            ");
            $stmt->execute([$eventId]);
            $event = $stmt->fetch(PDO::FETCH_ASSOC);

            Response::created($event, 'Event created successfully');
        } catch (PDOException $e) {
            error_log("Event creation PDO error: " . $e->getMessage());
            Response::error('Database error: ' . $e->getMessage(), 500);
        } catch (Exception $e) {
            error_log("Event creation error: " . $e->getMessage() . " in " . $e->getFile() . ":" . $e->getLine());
            Response::error('Failed to create event: ' . $e->getMessage(), 500);
        }
    }

    /**
     * Update event
     */
    public function update($id) {
        $auth = requireRole([ROLE_SUPER_ADMIN, ROLE_ORG_ADMIN, ROLE_FACULTY]);
        $currentUser = $auth->getUser();

        $stmt = $this->db->prepare("SELECT * FROM events WHERE id = ?");
        $stmt->execute([$id]);
        $event = $stmt->fetch();

        if (!$event) {
            Response::notFound('Event not found');
        }

        // Check permission
        if ($currentUser['role'] !== ROLE_SUPER_ADMIN && $event['created_by'] != $currentUser['id']) {
            Response::forbidden();
        }

        $data = json_decode(file_get_contents('php://input'), true);

        $allowedFields = [
            'title', 'description', 'organization_id', 'category_id', 'location', 'venue_details',
            'start_date', 'end_date', 'registration_deadline', 'max_participants', 'image',
            'points_reward', 'requires_approval', 'is_public', 'allow_waitlist'
        ];

        // Super admin can also update status
        if ($currentUser['role'] === ROLE_SUPER_ADMIN) {
            $allowedFields[] = 'status';
        }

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
        $stmt = $this->db->prepare("UPDATE events SET " . implode(', ', $updates) . " WHERE id = ?");
        $stmt->execute($params);

        // Log activity
        $this->logActivity($currentUser['id'], 'update_event', 'event', $id);

        // Get updated event
        $stmt = $this->db->prepare("
            SELECT e.*, o.name as organization_name, c.name as category_name
            FROM events e
            LEFT JOIN organizations o ON e.organization_id = o.id
            LEFT JOIN event_categories c ON e.category_id = c.id
            WHERE e.id = ?
        ");
        $stmt->execute([$id]);
        $event = $stmt->fetch();

        Response::success($event, 'Event updated successfully');
    }

    /**
     * Delete event
     */
    public function delete($id) {
        $auth = requireRole([ROLE_SUPER_ADMIN, ROLE_ORG_ADMIN, ROLE_FACULTY]);
        $currentUser = $auth->getUser();

        $stmt = $this->db->prepare("SELECT * FROM events WHERE id = ?");
        $stmt->execute([$id]);
        $event = $stmt->fetch();

        if (!$event) {
            Response::notFound('Event not found');
        }

        if ($currentUser['role'] !== ROLE_SUPER_ADMIN && $event['created_by'] != $currentUser['id']) {
            Response::forbidden();
        }

        // Soft delete - set status to cancelled
        $stmt = $this->db->prepare("UPDATE events SET status = 'cancelled' WHERE id = ?");
        $stmt->execute([$id]);

        // Notify registered users
        $stmt = $this->db->prepare("
            SELECT user_id FROM event_registrations WHERE event_id = ? AND status != 'cancelled'
        ");
        $stmt->execute([$id]);
        $registrations = $stmt->fetchAll();

        foreach ($registrations as $reg) {
            $this->createNotification(
                $reg['user_id'],
                NOTIF_EVENT,
                'Event Cancelled',
                "The event '{$event['title']}' has been cancelled.",
                null,
                ['event_id' => $id]
            );
        }

        Response::success(null, 'Event cancelled successfully');
    }

    /**
     * Register for event
     */
    public function register($eventId) {
        $auth = authenticate();
        $currentUser = $auth->getUser();

        $stmt = $this->db->prepare("SELECT * FROM events WHERE id = ? AND status IN ('approved', 'ongoing')");
        $stmt->execute([$eventId]);
        $event = $stmt->fetch();

        if (!$event) {
            Response::notFound('Event not found or not available for registration');
        }

        // Check registration deadline
        if ($event['registration_deadline'] && new DateTime($event['registration_deadline']) < new DateTime()) {
            Response::error('Registration deadline has passed', 400);
        }

        // Check if already registered
        $stmt = $this->db->prepare("
            SELECT * FROM event_registrations WHERE event_id = ? AND user_id = ?
        ");
        $stmt->execute([$eventId, $currentUser['id']]);
        $existing = $stmt->fetch();

        if ($existing) {
            if ($existing['status'] === 'cancelled') {
                // Re-register
                $stmt = $this->db->prepare("
                    UPDATE event_registrations SET status = 'registered', registered_at = NOW() 
                    WHERE event_id = ? AND user_id = ?
                ");
                $stmt->execute([$eventId, $currentUser['id']]);
            } else {
                Response::error('Already registered for this event', 409);
            }
        } else {
            // Check capacity
            $status = REG_REGISTERED;
            if ($event['max_participants']) {
                $stmt = $this->db->prepare("
                    SELECT COUNT(*) as count FROM event_registrations 
                    WHERE event_id = ? AND status NOT IN ('cancelled', 'waitlisted')
                ");
                $stmt->execute([$eventId]);
                $count = $stmt->fetch()['count'];

                if ($count >= $event['max_participants']) {
                    if ($event['allow_waitlist']) {
                        $status = REG_WAITLISTED;
                    } else {
                        Response::error('Event is at full capacity', 400);
                    }
                }
            }

            $data = json_decode(file_get_contents('php://input'), true);

            $stmt = $this->db->prepare("
                INSERT INTO event_registrations (event_id, user_id, status, registration_notes)
                VALUES (?, ?, ?, ?)
            ");
            $stmt->execute([
                $eventId,
                $currentUser['id'],
                $status,
                $data['notes'] ?? null
            ]);
        }

        // Update current participants count
        $stmt = $this->db->prepare("
            UPDATE events SET current_participants = (
                SELECT COUNT(*) FROM event_registrations 
                WHERE event_id = ? AND status NOT IN ('cancelled', 'waitlisted')
            ) WHERE id = ?
        ");
        $stmt->execute([$eventId, $eventId]);

        // Award points
        $this->awardPoints($currentUser['id'], POINTS_REGISTRATION, 'registration', 'Event registration', $eventId);

        // Create notification
        $this->createNotification(
            $currentUser['id'],
            NOTIF_EVENT,
            'Registration Successful',
            "You have successfully registered for '{$event['title']}'.",
            "/events/$eventId",
            ['event_id' => $eventId]
        );

        Response::success(['status' => $status], 'Registration successful');
    }

    /**
     * Cancel registration
     */
    public function cancelRegistration($eventId) {
        $auth = authenticate();
        $currentUser = $auth->getUser();

        $stmt = $this->db->prepare("
            SELECT * FROM event_registrations WHERE event_id = ? AND user_id = ?
        ");
        $stmt->execute([$eventId, $currentUser['id']]);
        $registration = $stmt->fetch();

        if (!$registration || $registration['status'] === 'cancelled') {
            Response::error('Registration not found', 404);
        }

        $stmt = $this->db->prepare("
            UPDATE event_registrations SET status = 'cancelled', cancelled_at = NOW()
            WHERE event_id = ? AND user_id = ?
        ");
        $stmt->execute([$eventId, $currentUser['id']]);

        // Update current participants count
        $stmt = $this->db->prepare("
            UPDATE events SET current_participants = (
                SELECT COUNT(*) FROM event_registrations 
                WHERE event_id = ? AND status NOT IN ('cancelled', 'waitlisted')
            ) WHERE id = ?
        ");
        $stmt->execute([$eventId, $eventId]);

        // Deduct points
        $this->awardPoints($currentUser['id'], -POINTS_REGISTRATION, 'deduction', 'Registration cancelled', $eventId);

        Response::success(null, 'Registration cancelled');
    }

    /**
     * Get event registrations
     */
    public function getRegistrations($eventId) {
        $auth = requireRole([ROLE_SUPER_ADMIN, ROLE_ORG_ADMIN, ROLE_FACULTY]);
        $currentUser = $auth->getUser();

        $stmt = $this->db->prepare("SELECT created_by FROM events WHERE id = ?");
        $stmt->execute([$eventId]);
        $event = $stmt->fetch();

        if (!$event) {
            Response::notFound('Event not found');
        }

        // Check permission
        if ($currentUser['role'] === ROLE_FACULTY && $event['created_by'] != $currentUser['id']) {
            Response::forbidden();
        }

        $status = $_GET['status'] ?? '';
        
        $where = "er.event_id = ?";
        $params = [$eventId];
        
        if ($status) {
            $where .= " AND er.status = ?";
            $params[] = $status;
        }

        $stmt = $this->db->prepare("
            SELECT er.*, u.name, u.email, u.student_id, u.avatar, u.department,
                   al.qr_scanned_at as attended_at
            FROM event_registrations er
            JOIN users u ON er.user_id = u.id
            LEFT JOIN attendance_logs al ON er.event_id = al.event_id AND er.user_id = al.user_id
            WHERE $where
            ORDER BY er.registered_at DESC
        ");
        $stmt->execute($params);
        $registrations = $stmt->fetchAll();

        Response::success($registrations);
    }

    /**
     * Get event attendance
     */
    public function getAttendance($eventId) {
        $auth = requireRole([ROLE_SUPER_ADMIN, ROLE_ORG_ADMIN, ROLE_FACULTY]);

        $stmt = $this->db->prepare("
            SELECT al.*, u.name, u.email, u.student_id, u.avatar,
                   v.name as verified_by_name
            FROM attendance_logs al
            JOIN users u ON al.user_id = u.id
            LEFT JOIN users v ON al.verified_by = v.id
            WHERE al.event_id = ?
            ORDER BY al.qr_scanned_at DESC
        ");
        $stmt->execute([$eventId]);
        $attendance = $stmt->fetchAll();

        Response::success($attendance);
    }

    /**
     * Get event QR code
     */
    public function getQRCode($eventId) {
        $auth = requireRole([ROLE_SUPER_ADMIN, ROLE_ORG_ADMIN, ROLE_FACULTY]);

        $stmt = $this->db->prepare("SELECT qr_code, qr_code_data, title FROM events WHERE id = ?");
        $stmt->execute([$eventId]);
        $event = $stmt->fetch();

        if (!$event) {
            Response::notFound('Event not found');
        }

        Response::success([
            'qr_code' => $event['qr_code'],
            'qr_data' => $event['qr_code_data'],
            'event_title' => $event['title']
        ]);
    }

    /**
     * Approve event
     */
    public function approve($eventId) {
        $auth = requireRole([ROLE_SUPER_ADMIN]);

        $stmt = $this->db->prepare("SELECT * FROM events WHERE id = ? AND status = 'pending'");
        $stmt->execute([$eventId]);
        $event = $stmt->fetch();

        if (!$event) {
            Response::notFound('Event not found or not pending approval');
        }

        $stmt = $this->db->prepare("UPDATE events SET status = 'approved' WHERE id = ?");
        $stmt->execute([$eventId]);

        // Notify creator
        $this->createNotification(
            $event['created_by'],
            NOTIF_EVENT,
            'Event Approved',
            "Your event '{$event['title']}' has been approved.",
            "/events/$eventId",
            ['event_id' => $eventId]
        );

        Response::success(null, 'Event approved');
    }

    /**
     * Reject event
     */
    public function reject($eventId) {
        $auth = requireRole([ROLE_SUPER_ADMIN]);

        $data = json_decode(file_get_contents('php://input'), true);

        $stmt = $this->db->prepare("SELECT * FROM events WHERE id = ? AND status = 'pending'");
        $stmt->execute([$eventId]);
        $event = $stmt->fetch();

        if (!$event) {
            Response::notFound('Event not found or not pending approval');
        }

        $stmt = $this->db->prepare("UPDATE events SET status = 'cancelled' WHERE id = ?");
        $stmt->execute([$eventId]);

        // Notify creator
        $reason = $data['reason'] ?? 'No reason provided';
        $this->createNotification(
            $event['created_by'],
            NOTIF_EVENT,
            'Event Rejected',
            "Your event '{$event['title']}' has been rejected. Reason: $reason",
            null,
            ['event_id' => $eventId, 'reason' => $reason]
        );

        Response::success(null, 'Event rejected');
    }

    /**
     * Get event feedback
     */
    public function getFeedback($eventId) {
        $auth = new AuthMiddleware();
        $auth->optionalAuth();

        $stmt = $this->db->prepare("
            SELECT f.*, u.name, u.avatar
            FROM feedback f
            LEFT JOIN users u ON f.user_id = u.id AND f.is_anonymous = 0
            WHERE f.event_id = ?
            ORDER BY f.created_at DESC
        ");
        $stmt->execute([$eventId]);
        $feedback = $stmt->fetchAll();

        // Calculate stats
        $stmt = $this->db->prepare("
            SELECT 
                COUNT(*) as total,
                AVG(overall_rating) as average,
                SUM(CASE WHEN overall_rating = 5 THEN 1 ELSE 0 END) as five_star,
                SUM(CASE WHEN overall_rating = 4 THEN 1 ELSE 0 END) as four_star,
                SUM(CASE WHEN overall_rating = 3 THEN 1 ELSE 0 END) as three_star,
                SUM(CASE WHEN overall_rating = 2 THEN 1 ELSE 0 END) as two_star,
                SUM(CASE WHEN overall_rating = 1 THEN 1 ELSE 0 END) as one_star
            FROM feedback WHERE event_id = ?
        ");
        $stmt->execute([$eventId]);
        $stats = $stmt->fetch();

        Response::success([
            'feedback' => $feedback,
            'stats' => $stats
        ]);
    }

    /**
     * Get event chat messages
     */
    public function getChat($eventId) {
        $auth = authenticate();

        $stmt = $this->db->prepare("
            SELECT cm.*, u.name, u.avatar, u.role
            FROM chat_messages cm
            JOIN users u ON cm.user_id = u.id
            WHERE cm.event_id = ? AND cm.is_deleted = 0
            ORDER BY cm.created_at ASC
            LIMIT 100
        ");
        $stmt->execute([$eventId]);
        $messages = $stmt->fetchAll();

        Response::success($messages);
    }

    /**
     * Award points to user
     */
    private function awardPoints($userId, $points, $actionType, $description, $eventId = null) {
        // Update user points
        $stmt = $this->db->prepare("UPDATE users SET points = points + ? WHERE id = ?");
        $stmt->execute([$points, $userId]);

        // Log points history
        $stmt = $this->db->prepare("
            INSERT INTO points_history (user_id, points, action_type, description, event_id)
            VALUES (?, ?, ?, ?, ?)
        ");
        $stmt->execute([$userId, $points, $actionType, $description, $eventId]);
    }

    /**
     * Log activity
     */
    private function logActivity($userId, $action, $entityType, $entityId, $details = null) {
        $stmt = $this->db->prepare("
            INSERT INTO activity_logs (user_id, action, entity_type, entity_id, details, ip_address, user_agent)
            VALUES (?, ?, ?, ?, ?, ?, ?)
        ");
        $stmt->execute([
            $userId,
            $action,
            $entityType,
            $entityId,
            $details ? json_encode($details) : null,
            $_SERVER['REMOTE_ADDR'] ?? null,
            $_SERVER['HTTP_USER_AGENT'] ?? null
        ]);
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

