<?php
// Generate password hash for admin123
$password = 'admin123';
$hash = password_hash($password, PASSWORD_DEFAULT);

echo "Password: $password\n";
echo "Hash: $hash\n";
echo "\n";
echo "SQL Command:\n";
echo "UPDATE users SET password =    '$hash' WHERE email = 'admin@campus.edu.ph';\n";
?>

