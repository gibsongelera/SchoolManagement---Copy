<?php
/**
 * Database Tables Diagnostic
 */
error_reporting(E_ALL);
ini_set('display_errors', 1);

require_once __DIR__ . '/config/database.php';

$database = new Database();
$db = $database->getConnection();

echo "<h1>Database Tables Check</h1>";

$requiredTables = [
    'users',
    'organizations',
    'organization_members',
    'events',
    'event_categories',
    'event_registrations',
    'attendance_logs',
    'announcements',
    'feedback',
    'certificates',
    'badges',
    'user_badges',
    'chat_messages',
    'notifications',
    'points_history',
    'activity_logs'
];

$missingTables = [];

foreach ($requiredTables as $table) {
    try {
        $stmt = $db->query("SELECT 1 FROM $table LIMIT 1");
        echo "<p style='color: green;'>✅ $table - exists</p>";
    } catch (PDOException $e) {
        echo "<p style='color: red;'>❌ $table - MISSING</p>";
        $missingTables[] = $table;
    }
}

if (!empty($missingTables)) {
    echo "<h2>Missing Tables SQL</h2>";
    echo "<p>Run these SQL commands to create the missing tables:</p>";
    
    // Read schema file and extract CREATE TABLE statements for missing tables
    $schemaFile = dirname(__DIR__) . '/database/schema.sql';
    if (file_exists($schemaFile)) {
        $schema = file_get_contents($schemaFile);
        
        foreach ($missingTables as $table) {
            $pattern = '/CREATE TABLE\s+' . preg_quote($table, '/') . '\s*\([^;]+\);/is';
            if (preg_match($pattern, $schema, $match)) {
                echo "<h3>$table</h3>";
                echo "<pre style='background: #f0f0f0; padding: 10px; overflow-x: auto;'>" . htmlspecialchars($match[0]) . "</pre>";
            }
        }
    }
    
    echo "<hr>";
    echo "<h2>Quick Fix</h2>";
    echo "<p>Or click below to auto-create missing tables:</p>";
    echo "<form method='POST'>";
    echo "<input type='hidden' name='create_tables' value='1'>";
    echo "<button type='submit' style='padding: 15px 30px; background: #28a745; color: white; border: none; border-radius: 5px; cursor: pointer; font-size: 16px;'>Create Missing Tables</button>";
    echo "</form>";
    
    if ($_SERVER['REQUEST_METHOD'] === 'POST' && isset($_POST['create_tables'])) {
        echo "<h3>Creating tables...</h3>";
        
        // Create missing tables
        $createStatements = [
            'organization_members' => "
                CREATE TABLE IF NOT EXISTS organization_members (
                    id INT PRIMARY KEY AUTO_INCREMENT,
                    organization_id INT NOT NULL,
                    user_id INT NOT NULL,
                    role ENUM('admin', 'moderator', 'member') DEFAULT 'member',
                    joined_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                    FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE,
                    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
                    UNIQUE KEY unique_membership (organization_id, user_id)
                ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
            ",
            'activity_logs' => "
                CREATE TABLE IF NOT EXISTS activity_logs (
                    id INT PRIMARY KEY AUTO_INCREMENT,
                    user_id INT,
                    action VARCHAR(100) NOT NULL,
                    entity_type VARCHAR(50),
                    entity_id INT,
                    details JSON,
                    ip_address VARCHAR(45),
                    user_agent TEXT,
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
                ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
            ",
            'points_history' => "
                CREATE TABLE IF NOT EXISTS points_history (
                    id INT PRIMARY KEY AUTO_INCREMENT,
                    user_id INT NOT NULL,
                    points INT NOT NULL,
                    action_type VARCHAR(50) NOT NULL,
                    description VARCHAR(255),
                    event_id INT,
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
                    FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE SET NULL
                ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
            ",
            'badges' => "
                CREATE TABLE IF NOT EXISTS badges (
                    id INT PRIMARY KEY AUTO_INCREMENT,
                    name VARCHAR(100) NOT NULL,
                    description TEXT,
                    icon VARCHAR(255),
                    color VARCHAR(20),
                    points_required INT DEFAULT 0,
                    events_required INT DEFAULT 0,
                    is_active BOOLEAN DEFAULT TRUE,
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
            ",
            'user_badges' => "
                CREATE TABLE IF NOT EXISTS user_badges (
                    id INT PRIMARY KEY AUTO_INCREMENT,
                    user_id INT NOT NULL,
                    badge_id INT NOT NULL,
                    earned_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
                    FOREIGN KEY (badge_id) REFERENCES badges(id) ON DELETE CASCADE,
                    UNIQUE KEY unique_user_badge (user_id, badge_id)
                ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
            ",
            'chat_messages' => "
                CREATE TABLE IF NOT EXISTS chat_messages (
                    id INT PRIMARY KEY AUTO_INCREMENT,
                    event_id INT NOT NULL,
                    user_id INT NOT NULL,
                    message TEXT NOT NULL,
                    is_deleted BOOLEAN DEFAULT FALSE,
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                    FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE CASCADE,
                    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
                ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
            ",
            'certificates' => "
                CREATE TABLE IF NOT EXISTS certificates (
                    id INT PRIMARY KEY AUTO_INCREMENT,
                    event_id INT NOT NULL,
                    user_id INT NOT NULL,
                    certificate_code VARCHAR(50) UNIQUE NOT NULL,
                    certificate_url VARCHAR(255),
                    generated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                    FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE CASCADE,
                    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
                    UNIQUE KEY unique_certificate (event_id, user_id)
                ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
            "
        ];
        
        foreach ($missingTables as $table) {
            if (isset($createStatements[$table])) {
                try {
                    $db->exec($createStatements[$table]);
                    echo "<p style='color: green;'>✅ Created $table</p>";
                } catch (PDOException $e) {
                    echo "<p style='color: red;'>❌ Failed to create $table: " . $e->getMessage() . "</p>";
                }
            }
        }
        
        echo "<p>Refresh the page to verify tables were created.</p>";
    }
} else {
    echo "<h2 style='color: green;'>✅ All required tables exist!</h2>";
}

echo "<hr>";
echo "<p><a href='http://localhost:5173' style='background:#007bff;color:white;padding:10px 20px;text-decoration:none;border-radius:5px;'>Go to App →</a></p>";
?>

