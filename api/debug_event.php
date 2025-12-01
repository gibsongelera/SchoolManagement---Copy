<?php
/**
 * Debug Event Creation Request
 */
error_reporting(E_ALL);
ini_set('display_errors', 0);
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: http://localhost:5173');
header('Access-Control-Allow-Methods: POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization');
header('Access-Control-Allow-Credentials: true');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

require_once __DIR__ . '/config/constants.php';
require_once __DIR__ . '/config/database.php';
require_once __DIR__ . '/utils/Response.php';
require_once __DIR__ . '/utils/Validator.php';
require_once __DIR__ . '/utils/JWT.php';
require_once __DIR__ . '/middleware/AuthMiddleware.php';
require_once __DIR__ . '/utils/QRGenerator.php';

try {
    // Get raw input
    $rawInput = file_get_contents('php://input');
    $data = json_decode($rawInput, true);
    
    // Get auth
    $auth = new AuthMiddleware();
    $auth->authenticate();
    $currentUser = $auth->getUser();
    
    if (!$currentUser) {
        echo json_encode(['error' => 'Not authenticated']);
        exit;
    }
    
    // Log what we received
    $debug = [
        'user' => $currentUser,
        'raw_input' => $rawInput,
        'parsed_data' => $data,
        'data_keys' => $data ? array_keys($data) : null
    ];
    
    // Try to create event
    $database = new Database();
    $db = $database->getConnection();
    
    // Convert dates
    $startDateStr = str_replace('T', ' ', $data['start_date'] ?? '');
    $endDateStr = str_replace('T', ' ', $data['end_date'] ?? '');
    
    $startDate = new DateTime($startDateStr);
    $endDate = new DateTime($endDateStr);
    
    $registrationDeadline = null;
    if (!empty($data['registration_deadline'])) {
        $registrationDeadline = str_replace('T', ' ', $data['registration_deadline']);
    }
    
    $status = $currentUser['role'] === 'super_admin' ? 'approved' : 'pending';
    $qrCodeData = uniqid('event_', true);
    
    $values = [
        $data['title'] ?? 'No title',
        $data['description'] ?? '',
        !empty($data['organization_id']) ? (int)$data['organization_id'] : null,
        !empty($data['category_id']) ? (int)$data['category_id'] : null,
        (int)$currentUser['id'],
        $data['location'] ?? '',
        $data['venue_details'] ?? null,
        $startDate->format('Y-m-d H:i:s'),
        $endDate->format('Y-m-d H:i:s'),
        $registrationDeadline,
        !empty($data['max_participants']) ? (int)$data['max_participants'] : null,
        !empty($data['image']) ? $data['image'] : null,
        $qrCodeData,
        $status,
        (int)($data['points_reward'] ?? 10),
        isset($data['requires_approval']) ? ($data['requires_approval'] ? 1 : 0) : 1,
        isset($data['is_public']) ? ($data['is_public'] ? 1 : 0) : 1,
        isset($data['allow_waitlist']) ? ($data['allow_waitlist'] ? 1 : 0) : 1
    ];
    
    $debug['prepared_values'] = $values;
    
    $stmt = $db->prepare("
        INSERT INTO events (
            title, description, organization_id, category_id, created_by, location, venue_details,
            start_date, end_date, registration_deadline, max_participants, image, qr_code_data,
            status, points_reward, requires_approval, is_public, allow_waitlist
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ");
    
    $stmt->execute($values);
    $eventId = $db->lastInsertId();
    
    echo json_encode([
        'success' => true,
        'message' => 'Event created!',
        'event_id' => $eventId,
        'debug' => $debug
    ]);
    
} catch (PDOException $e) {
    echo json_encode([
        'success' => false,
        'error' => 'PDO Error: ' . $e->getMessage(),
        'code' => $e->getCode()
    ]);
} catch (Exception $e) {
    echo json_encode([
        'success' => false,
        'error' => $e->getMessage(),
        'file' => $e->getFile(),
        'line' => $e->getLine()
    ]);
}

