<?php
/**
 * CORS Configuration
 * Campus Event Management System
 */

require_once __DIR__ . '/../utils/Security.php';

function setCorsHeaders() {
    // Allowed origins
    $allowedOrigins = [
        'http://localhost:5173',
        'http://localhost:3000',
        'http://localhost:5174',
    ];
    
    // Get the origin from the request
    $origin = $_SERVER['HTTP_ORIGIN'] ?? '';
    
    // Check if origin is allowed
    if (in_array($origin, $allowedOrigins)) {
        header("Access-Control-Allow-Origin: $origin");
    } elseif (preg_match('/^https?:\/\/localhost(:\d+)?$/', $origin)) {
        // Allow any localhost port in development
        header("Access-Control-Allow-Origin: $origin");
    } else {
        // Default to first allowed origin
        header("Access-Control-Allow-Origin: " . $allowedOrigins[0]);
    }
    
    // Set CORS headers
    header("Access-Control-Allow-Credentials: true");
    header("Access-Control-Max-Age: 86400");
    header("Access-Control-Allow-Headers: Content-Type, Authorization, X-Requested-With, Accept, Origin, X-CSRF-Token");
    header("Access-Control-Allow-Methods: GET, POST, PUT, PATCH, DELETE, OPTIONS");
    
    // Security headers
    header("X-Frame-Options: DENY");
    header("X-Content-Type-Options: nosniff");
    header("X-XSS-Protection: 1; mode=block");
    header("Referrer-Policy: strict-origin-when-cross-origin");
    
    // Remove sensitive headers
    header_remove("X-Powered-By");
    
    // Handle preflight requests immediately
    if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
        http_response_code(200);
        exit(0);
    }
    
    // Set content type for API responses
    header("Content-Type: application/json; charset=UTF-8");
}
