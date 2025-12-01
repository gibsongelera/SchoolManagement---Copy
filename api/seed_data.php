<?php
/**
 * Seed sample data
 */
error_reporting(E_ALL);
ini_set('display_errors', 1);

require_once __DIR__ . '/config/database.php';

$database = new Database();
$db = $database->getConnection();

echo "<h2>Seeding Sample Data</h2>";

// Add sample organizations
$organizations = [
    ['Student Council', 'The official student government organization', '#3498db'],
    ['Tech Club', 'For technology and programming enthusiasts', '#9b59b6'],
    ['Sports Committee', 'Organizing sports events and activities', '#27ae60'],
    ['Arts & Culture Society', 'Promoting arts and cultural activities', '#e74c3c'],
    ['Academic Excellence Club', 'Supporting academic growth and development', '#f39c12']
];

echo "<h3>Adding Organizations...</h3>";
$stmt = $db->prepare("INSERT IGNORE INTO organizations (name, description, is_active) VALUES (?, ?, 1)");
foreach ($organizations as $org) {
    try {
        $stmt->execute([$org[0], $org[1]]);
        echo "<p>✅ Added: {$org[0]}</p>";
    } catch (Exception $e) {
        echo "<p>⚠️ {$org[0]}: " . $e->getMessage() . "</p>";
    }
}

// Add sample events
echo "<h3>Adding Sample Events...</h3>";

// Get admin user ID
$stmt = $db->query("SELECT id FROM users WHERE role = 'super_admin' LIMIT 1");
$admin = $stmt->fetch();
$adminId = $admin ? $admin['id'] : 1;

// Get first organization
$stmt = $db->query("SELECT id FROM organizations LIMIT 1");
$org = $stmt->fetch();
$orgId = $org ? $org['id'] : null;

$events = [
    [
        'title' => 'Welcome Week Orientation',
        'description' => 'Join us for the official welcome week orientation for all students. Learn about campus resources, meet new friends, and get ready for an exciting semester!',
        'location' => 'Main Auditorium',
        'start_date' => date('Y-m-d H:i:s', strtotime('+3 days 9:00')),
        'end_date' => date('Y-m-d H:i:s', strtotime('+3 days 12:00')),
        'status' => 'approved',
        'category_id' => 1,
        'points_reward' => 15
    ],
    [
        'title' => 'Basketball Tournament 2024',
        'description' => 'Annual inter-department basketball tournament. Form your team and compete for the championship!',
        'location' => 'Sports Complex',
        'start_date' => date('Y-m-d H:i:s', strtotime('+7 days 14:00')),
        'end_date' => date('Y-m-d H:i:s', strtotime('+7 days 18:00')),
        'status' => 'approved',
        'category_id' => 2,
        'points_reward' => 20
    ],
    [
        'title' => 'Tech Talk: AI in Education',
        'description' => 'Learn about the latest developments in artificial intelligence and how it\'s transforming education.',
        'location' => 'IT Building, Room 201',
        'start_date' => date('Y-m-d H:i:s', strtotime('+5 days 15:00')),
        'end_date' => date('Y-m-d H:i:s', strtotime('+5 days 17:00')),
        'status' => 'approved',
        'category_id' => 6,
        'points_reward' => 10
    ],
    [
        'title' => 'Cultural Night Festival',
        'description' => 'Celebrate diversity with performances, food, and activities from different cultures around the world.',
        'location' => 'Campus Grounds',
        'start_date' => date('Y-m-d H:i:s', strtotime('+14 days 18:00')),
        'end_date' => date('Y-m-d H:i:s', strtotime('+14 days 22:00')),
        'status' => 'approved',
        'category_id' => 3,
        'points_reward' => 25
    ],
    [
        'title' => 'Career Fair 2024',
        'description' => 'Meet with top employers and explore internship and job opportunities. Bring your resume!',
        'location' => 'Convention Center',
        'start_date' => date('Y-m-d H:i:s', strtotime('+10 days 10:00')),
        'end_date' => date('Y-m-d H:i:s', strtotime('+10 days 16:00')),
        'status' => 'approved',
        'category_id' => 5,
        'points_reward' => 15
    ]
];

$stmt = $db->prepare("
    INSERT INTO events (title, description, location, start_date, end_date, status, category_id, organization_id, created_by, points_reward, qr_code_data, is_public)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)
");

foreach ($events as $event) {
    try {
        $qrData = uniqid('event_', true);
        $stmt->execute([
            $event['title'],
            $event['description'],
            $event['location'],
            $event['start_date'],
            $event['end_date'],
            $event['status'],
            $event['category_id'],
            $orgId,
            $adminId,
            $event['points_reward'],
            $qrData
        ]);
        echo "<p>✅ Added event: {$event['title']}</p>";
    } catch (Exception $e) {
        echo "<p>⚠️ {$event['title']}: " . $e->getMessage() . "</p>";
    }
}

echo "<hr>";
echo "<h3>Done!</h3>";
echo "<p><strong>Now go back to your app and:</strong></p>";
echo "<ol>";
echo "<li>Login with: admin@campus.edu.ph / admin123</li>";
echo "<li>Browse events to see the sample data</li>";
echo "<li>Try creating a new event</li>";
echo "</ol>";
echo "<p><a href='http://localhost:5173' style='background:#007bff;color:white;padding:10px 20px;text-decoration:none;border-radius:5px;'>Go to App →</a></p>";
?>

