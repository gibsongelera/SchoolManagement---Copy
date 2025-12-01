<?php
/**
 * Application Constants
 * Campus Event Management System
 */

// Load environment variables from .env file if exists
$envFile = dirname(__DIR__, 2) . '/.env';
if (file_exists($envFile)) {
    $lines = file($envFile, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES);
    foreach ($lines as $line) {
        if (strpos(trim($line), '#') === 0) continue;
        if (strpos($line, '=') !== false) {
            list($name, $value) = explode('=', $line, 2);
            $name = trim($name);
            $value = trim($value, " \t\n\r\0\x0B\"'");
            if (!array_key_exists($name, $_ENV)) {
                putenv("$name=$value");
                $_ENV[$name] = $value;
            }
        }
    }
}

// Application Settings
define('APP_NAME', 'Campus Event Management System');
define('APP_VERSION', '1.0.0');
define('APP_URL', getenv('APP_URL') ?: 'http://localhost/SchoolManagement');
define('API_URL', APP_URL . '/api');
define('CLIENT_URL', getenv('CLIENT_URL') ?: 'http://localhost:5173');

// JWT Configuration - Use secure random key or environment variable
// IMPORTANT: In production, always set JWT_SECRET as environment variable
$defaultJwtSecret = bin2hex(random_bytes(32)); // Fallback random secret (not persistent)
define('JWT_SECRET', getenv('JWT_SECRET') ?: $defaultJwtSecret);
define('JWT_ALGORITHM', 'HS256');
define('JWT_EXPIRY', (int)(getenv('JWT_EXPIRY') ?: 86400)); // 24 hours in seconds
define('JWT_REFRESH_EXPIRY', (int)(getenv('JWT_REFRESH_EXPIRY') ?: 604800)); // 7 days in seconds

// File Upload Settings
define('UPLOAD_PATH', dirname(__DIR__, 2) . '/uploads/');
define('MAX_FILE_SIZE', 5 * 1024 * 1024); // 5MB
define('ALLOWED_IMAGE_TYPES', ['image/jpeg', 'image/png', 'image/gif', 'image/webp']);
define('ALLOWED_DOC_TYPES', ['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document']);

// QR Code Settings
define('QR_CODE_PATH', dirname(__DIR__, 2) . '/uploads/qrcodes/');
define('QR_CODE_SIZE', 300);

// Certificate Settings
define('CERTIFICATE_PATH', dirname(__DIR__, 2) . '/uploads/certificates/');
define('CERTIFICATE_TEMPLATE_PATH', dirname(__DIR__, 2) . '/assets/templates/');

// Gamification Points
define('POINTS_REGISTRATION', 5);
define('POINTS_ATTENDANCE', 10);
define('POINTS_FEEDBACK', 5);
define('POINTS_BADGE_EARNED', 10);

// User Roles
define('ROLE_SUPER_ADMIN', 'super_admin');
define('ROLE_ORG_ADMIN', 'org_admin');
define('ROLE_FACULTY', 'faculty');
define('ROLE_STUDENT', 'student');

// Event Status
define('EVENT_DRAFT', 'draft');
define('EVENT_PENDING', 'pending');
define('EVENT_APPROVED', 'approved');
define('EVENT_ONGOING', 'ongoing');
define('EVENT_COMPLETED', 'completed');
define('EVENT_CANCELLED', 'cancelled');

// Registration Status
define('REG_REGISTERED', 'registered');
define('REG_WAITLISTED', 'waitlisted');
define('REG_CONFIRMED', 'confirmed');
define('REG_CANCELLED', 'cancelled');
define('REG_ATTENDED', 'attended');

// Notification Types
define('NOTIF_EVENT', 'event');
define('NOTIF_ANNOUNCEMENT', 'announcement');
define('NOTIF_REMINDER', 'reminder');
define('NOTIF_FEEDBACK', 'feedback');
define('NOTIF_CERTIFICATE', 'certificate');
define('NOTIF_BADGE', 'badge');
define('NOTIF_CHAT', 'chat');
define('NOTIF_SYSTEM', 'system');

// Email Settings (configure for your SMTP)
define('MAIL_HOST', 'smtp.gmail.com');
define('MAIL_PORT', 587);
define('MAIL_USERNAME', '');
define('MAIL_PASSWORD', '');
define('MAIL_FROM_ADDRESS', 'noreply@campus.edu.ph');
define('MAIL_FROM_NAME', APP_NAME);

// School Settings
define('SCHOOL_NAME', 'Campus University');
define('SCHOOL_EMAIL_DOMAIN', 'edu.ph');
define('STUDENT_ID_PATTERN', '/^[0-9]{4}-[0-9]{5}$/');

// Socket.io Server
define('SOCKET_SERVER_URL', 'http://localhost:3001');

// Timezone
date_default_timezone_set('Asia/Manila');

