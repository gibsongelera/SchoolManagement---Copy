<?php
/**
 * Event Creation Diagnostic
 */
error_reporting(E_ALL);
ini_set('display_errors', 1);

require_once __DIR__ . '/config/constants.php';
require_once __DIR__ . '/config/database.php';
require_once __DIR__ . '/utils/Response.php';
require_once __DIR__ . '/utils/Validator.php';
require_once __DIR__ . '/utils/JWT.php';
require_once __DIR__ . '/middleware/AuthMiddleware.php';

echo "<h1>Event Creation Diagnostic</h1>";

$database = new Database();
$db = $database->getConnection();

echo "<h2>1. Checking Required Tables</h2>";

$tables = ['events', 'users', 'organizations', 'event_categories', 'activity_logs', 'notifications'];
foreach ($tables as $table) {
    try {
        $stmt = $db->query("SELECT 1 FROM $table LIMIT 1");
        echo "<p style='color:green;'>✅ $table - exists</p>";
    } catch (PDOException $e) {
        echo "<p style='color:red;'>❌ $table - MISSING: " . $e->getMessage() . "</p>";
    }
}

echo "<h2>2. Checking Constants</h2>";
$constants = ['ROLE_SUPER_ADMIN', 'ROLE_ORG_ADMIN', 'ROLE_FACULTY', 'EVENT_PENDING', 'EVENT_APPROVED', 'POINTS_ATTENDANCE', 'NOTIF_EVENT'];
foreach ($constants as $const) {
    if (defined($const)) {
        echo "<p style='color:green;'>✅ $const = " . constant($const) . "</p>";
    } else {
        echo "<p style='color:red;'>❌ $const - NOT DEFINED</p>";
    }
}

echo "<h2>3. Checking Events Table Structure</h2>";
try {
    $stmt = $db->query("DESCRIBE events");
    $columns = $stmt->fetchAll(PDO::FETCH_ASSOC);
    echo "<table border='1' cellpadding='5'>";
    echo "<tr><th>Column</th><th>Type</th><th>Null</th><th>Default</th></tr>";
    foreach ($columns as $col) {
        echo "<tr><td>{$col['Field']}</td><td>{$col['Type']}</td><td>{$col['Null']}</td><td>{$col['Default']}</td></tr>";
    }
    echo "</table>";
} catch (Exception $e) {
    echo "<p style='color:red;'>Error: " . $e->getMessage() . "</p>";
}

echo "<h2>4. Test Event Insert</h2>";
try {
    // Get a user
    $stmt = $db->query("SELECT id, name FROM users WHERE role = 'super_admin' LIMIT 1");
    $user = $stmt->fetch(PDO::FETCH_ASSOC);
    
    if (!$user) {
        echo "<p style='color:red;'>No super_admin user found!</p>";
    } else {
        echo "<p>Testing with user: {$user['name']} (ID: {$user['id']})</p>";
        
        $testData = [
            'title' => 'Test Event ' . time(),
            'description' => 'Test description',
            'location' => 'Test Location',
            'start_date' => date('Y-m-d H:i:s', strtotime('+1 day')),
            'end_date' => date('Y-m-d H:i:s', strtotime('+1 day +2 hours')),
            'qr_code_data' => uniqid('test_', true),
            'status' => 'approved',
            'points_reward' => 10,
            'requires_approval' => 1,
            'is_public' => 1,
            'allow_waitlist' => 1,
            'created_by' => $user['id']
        ];
        
        $stmt = $db->prepare("
            INSERT INTO events (
                title, description, location, start_date, end_date, 
                qr_code_data, status, points_reward, requires_approval, 
                is_public, allow_waitlist, created_by
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ");
        
        $stmt->execute([
            $testData['title'],
            $testData['description'],
            $testData['location'],
            $testData['start_date'],
            $testData['end_date'],
            $testData['qr_code_data'],
            $testData['status'],
            $testData['points_reward'],
            $testData['requires_approval'],
            $testData['is_public'],
            $testData['allow_waitlist'],
            $testData['created_by']
        ]);
        
        $eventId = $db->lastInsertId();
        echo "<p style='color:green;'>✅ Test event created successfully! ID: $eventId</p>";
        
        // Clean up - delete test event
        $db->exec("DELETE FROM events WHERE id = $eventId");
        echo "<p>Test event deleted.</p>";
    }
} catch (Exception $e) {
    echo "<p style='color:red;'>❌ Error inserting event: " . $e->getMessage() . "</p>";
    echo "<pre>" . $e->getTraceAsString() . "</pre>";
}

echo "<h2>5. Check QRGenerator</h2>";
try {
    require_once __DIR__ . '/utils/QRGenerator.php';
    echo "<p style='color:green;'>✅ QRGenerator loaded</p>";
    
    $qr = new QRGenerator();
    echo "<p style='color:green;'>✅ QRGenerator instantiated</p>";
} catch (Exception $e) {
    echo "<p style='color:red;'>❌ QRGenerator error: " . $e->getMessage() . "</p>";
}

echo "<hr><p><a href='http://localhost:5173/admin/events/create'>Go back to Create Event →</a></p>";
?>

