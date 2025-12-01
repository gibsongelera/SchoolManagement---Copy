<?php
/**
 * Application Constants
 * Campus Event Management System
 */

// Application Settings
define('APP_NAME', 'Campus Event Management System');
define('APP_VERSION', '1.0.0');
define('APP_URL', 'http://localhost/SchoolManagement');
define('API_URL', APP_URL . '/api');
define('CLIENT_URL', 'http://localhost:5173');

// JWT Configuration
// SECURITY NOTE: In production, use environment variable: getenv('JWT_SECRET')
// Generate a new secret with: openssl rand -base64 64
define('JWT_SECRET', getenv('JWT_SECRET') ?: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkpvaG4gRG9lIiwiYWRtaW4iOnRydWUsImlhdCI6MTUxNjIzOTAyMn0.KMUFsIDTnFmyG3nMiGM6H9FNFUROf3wh7SmqJp-QV30');
define('JWT_ALGORITHM', 'HS256');
define('JWT_EXPIRY', 86400); // 24 hours in seconds
define('JWT_REFRESH_EXPIRY', 604800); // 7 days in seconds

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

