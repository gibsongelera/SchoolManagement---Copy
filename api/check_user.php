<?php
/**
 * Diagnostic script to check user and fix password
 */

// Database connection
$host = 'localhost';
$dbname = 'campus_events';
$username = 'root';
$password = '';

try {
    $pdo = new PDO("mysql:host=$host;dbname=$dbname;charset=utf8mb4", $username, $password);
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    
    echo "<h2>Database Connected Successfully!</h2>";
    
    // Check if user exists
    $stmt = $pdo->query("SELECT id, email, password, name, role, is_active FROM users WHERE email = 'admin@campus.edu.ph'");
    $user = $stmt->fetch(PDO::FETCH_ASSOC);
    
    if ($user) {
        echo "<h3>User Found:</h3>";
        echo "<pre>";
        echo "ID: " . $user['id'] . "\n";
        echo "Email: " . $user['email'] . "\n";
        echo "Name: " . $user['name'] . "\n";
        echo "Role: " . $user['role'] . "\n";
        echo "Active: " . ($user['is_active'] ? 'Yes' : 'No') . "\n";
        echo "Password Hash: " . $user['password'] . "\n";
        echo "</pre>";
        
        // Test password verification
        $testPasswords = ['password', 'admin123', 'Password', 'Password123'];
        echo "<h3>Password Tests:</h3>";
        foreach ($testPasswords as $testPwd) {
            $result = password_verify($testPwd, $user['password']) ? '✅ MATCH' : '❌ No match';
            echo "Testing '$testPwd': $result<br>";
        }
        
        // Option to reset password
        echo "<hr>";
        echo "<h3>Reset Password to 'admin123':</h3>";
        
        if (isset($_GET['reset']) && $_GET['reset'] === 'yes') {
            $newHash = password_hash('admin123', PASSWORD_DEFAULT);
            $stmt = $pdo->prepare("UPDATE users SET password = ? WHERE email = 'admin@campus.edu.ph'");
            $stmt->execute([$newHash]);
            echo "<p style='color:green; font-weight:bold;'>✅ Password has been reset to 'admin123'!</p>";
            echo "<p>Now go back and login with:<br>Email: admin@campus.edu.ph<br>Password: admin123</p>";
        } else {
            echo "<p><a href='?reset=yes' style='background:#007bff;color:white;padding:10px 20px;text-decoration:none;border-radius:5px;'>Click here to reset password to 'admin123'</a></p>";
        }
        
    } else {
        echo "<h3 style='color:red;'>User NOT Found!</h3>";
        echo "<p>The admin user doesn't exist. Creating one now...</p>";
        
        $hash = password_hash('admin123', PASSWORD_DEFAULT);
        $stmt = $pdo->prepare("
            INSERT INTO users (student_id, email, password, name, role, points, is_active, email_verified) 
            VALUES ('ADMIN-001', 'admin@campus.edu.ph', ?, 'System Administrator', 'super_admin', 0, 1, 1)
        ");
        $stmt->execute([$hash]);
        
        echo "<p style='color:green;'>✅ Admin user created!</p>";
        echo "<p>Login with:<br>Email: admin@campus.edu.ph<br>Password: admin123</p>";
    }
    
    // Show all users
    echo "<hr><h3>All Users in Database:</h3>";
    $stmt = $pdo->query("SELECT id, email, name, role FROM users LIMIT 10");
    $users = $stmt->fetchAll(PDO::FETCH_ASSOC);
    
    if (count($users) > 0) {
        echo "<table border='1' cellpadding='8'>";
        echo "<tr><th>ID</th><th>Email</th><th>Name</th><th>Role</th></tr>";
        foreach ($users as $u) {
            echo "<tr><td>{$u['id']}</td><td>{$u['email']}</td><td>{$u['name']}</td><td>{$u['role']}</td></tr>";
        }
        echo "</table>";
    } else {
        echo "<p>No users found in database.</p>";
    }
    
} catch (PDOException $e) {
    echo "<h2 style='color:red;'>Database Error:</h2>";
    echo "<p>" . $e->getMessage() . "</p>";
    echo "<p>Make sure:</p>";
    echo "<ul>";
    echo "<li>MySQL is running in XAMPP</li>";
    echo "<li>Database 'campus_events' exists</li>";
    echo "<li>Username/password are correct (default: root with no password)</li>";
    echo "</ul>";
}
?>

