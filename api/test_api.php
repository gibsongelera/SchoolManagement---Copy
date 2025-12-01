<?php
/**
 * API Diagnostic Test
 */
error_reporting(E_ALL);
ini_set('display_errors', 1);

echo "<h2>API Diagnostic Test</h2>";

// Test 1: Database Connection
echo "<h3>1. Database Connection</h3>";
try {
    require_once __DIR__ . '/config/database.php';
    $database = new Database();
    $db = $database->getConnection();
    echo "<p style='color:green;'>✅ Database connection successful</p>";
} catch (Exception $e) {
    echo "<p style='color:red;'>❌ Database error: " . $e->getMessage() . "</p>";
    exit;
}

// Test 2: Constants
echo "<h3>2. Constants</h3>";
require_once __DIR__ . '/config/constants.php';
echo "<p>APP_NAME: " . APP_NAME . "</p>";
echo "<p>ROLE_SUPER_ADMIN: " . ROLE_SUPER_ADMIN . "</p>";
echo "<p style='color:green;'>✅ Constants loaded</p>";

// Test 3: Utilities
echo "<h3>3. Utilities</h3>";
try {
    require_once __DIR__ . '/utils/Response.php';
    require_once __DIR__ . '/utils/Validator.php';
    require_once __DIR__ . '/utils/JWT.php';
    echo "<p style='color:green;'>✅ Utilities loaded</p>";
} catch (Exception $e) {
    echo "<p style='color:red;'>❌ Utility error: " . $e->getMessage() . "</p>";
}

// Test 4: Middleware
echo "<h3>4. Middleware</h3>";
try {
    require_once __DIR__ . '/middleware/AuthMiddleware.php';
    echo "<p style='color:green;'>✅ Middleware loaded</p>";
} catch (Exception $e) {
    echo "<p style='color:red;'>❌ Middleware error: " . $e->getMessage() . "</p>";
}

// Test 5: Check Users Table
echo "<h3>5. Users in Database</h3>";
try {
    $stmt = $db->query("SELECT id, email, name, role, password FROM users LIMIT 5");
    $users = $stmt->fetchAll(PDO::FETCH_ASSOC);
    
    if (count($users) > 0) {
        echo "<table border='1' cellpadding='5'>";
        echo "<tr><th>ID</th><th>Email</th><th>Name</th><th>Role</th><th>Has Password</th></tr>";
        foreach ($users as $user) {
            echo "<tr>";
            echo "<td>{$user['id']}</td>";
            echo "<td>{$user['email']}</td>";
            echo "<td>{$user['name']}</td>";
            echo "<td>{$user['role']}</td>";
            echo "<td>" . (!empty($user['password']) ? 'Yes' : 'No') . "</td>";
            echo "</tr>";
        }
        echo "</table>";
    } else {
        echo "<p style='color:orange;'>⚠️ No users found in database</p>";
    }
} catch (Exception $e) {
    echo "<p style='color:red;'>❌ Query error: " . $e->getMessage() . "</p>";
}

// Test 6: Test password_verify
echo "<h3>6. Password Verification Test</h3>";
try {
    $stmt = $db->prepare("SELECT password FROM users WHERE email = 'admin@campus.edu.ph'");
    $stmt->execute();
    $user = $stmt->fetch(PDO::FETCH_ASSOC);
    
    if ($user) {
        $hash = $user['password'];
        echo "<p>Stored hash: <code>" . substr($hash, 0, 30) . "...</code></p>";
        
        $testPasswords = ['password', 'admin123', 'Password123'];
        foreach ($testPasswords as $pwd) {
            $result = password_verify($pwd, $hash);
            $icon = $result ? '✅' : '❌';
            echo "<p>$icon Testing '$pwd': " . ($result ? 'MATCH' : 'No match') . "</p>";
        }
    } else {
        echo "<p style='color:red;'>Admin user not found!</p>";
    }
} catch (Exception $e) {
    echo "<p style='color:red;'>❌ Error: " . $e->getMessage() . "</p>";
}

// Test 7: Organizations
echo "<h3>7. Organizations Table</h3>";
try {
    $stmt = $db->query("SELECT COUNT(*) as count FROM organizations");
    $count = $stmt->fetch()['count'];
    echo "<p>Organizations count: $count</p>";
    
    if ($count == 0) {
        echo "<p style='color:orange;'>⚠️ No organizations found. This might cause issues.</p>";
    }
} catch (Exception $e) {
    echo "<p style='color:red;'>❌ Error: " . $e->getMessage() . "</p>";
}

// Test 8: Categories
echo "<h3>8. Event Categories</h3>";
try {
    $stmt = $db->query("SELECT * FROM event_categories LIMIT 5");
    $categories = $stmt->fetchAll(PDO::FETCH_ASSOC);
    
    if (count($categories) > 0) {
        echo "<ul>";
        foreach ($categories as $cat) {
            echo "<li>{$cat['name']} (ID: {$cat['id']})</li>";
        }
        echo "</ul>";
    } else {
        echo "<p style='color:orange;'>⚠️ No categories found</p>";
    }
} catch (Exception $e) {
    echo "<p style='color:red;'>❌ Error: " . $e->getMessage() . "</p>";
}

// Quick Fix Button
echo "<hr><h3>Quick Fix: Reset Admin Password</h3>";
if (isset($_GET['fix_password'])) {
    $newHash = password_hash('admin123', PASSWORD_DEFAULT);
    $stmt = $db->prepare("UPDATE users SET password = ? WHERE email = 'admin@campus.edu.ph'");
    $stmt->execute([$newHash]);
    echo "<p style='color:green; font-weight:bold;'>✅ Password reset to 'admin123'!</p>";
    echo "<p>Now login with: admin@campus.edu.ph / admin123</p>";
} else {
    echo "<p><a href='?fix_password=1' style='background:#28a745;color:white;padding:10px 20px;text-decoration:none;border-radius:5px;'>Reset Admin Password to 'admin123'</a></p>";
}

echo "<hr><p><strong>If everything above is green, go back to your app and try logging in.</strong></p>";
?>

