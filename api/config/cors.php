<?php
/**
 * CORS Configuration
 * Campus Event Management System
 */

function setCorsHeaders() {
    // Remove any previously set CORS headers to avoid duplicates
    header_remove('Access-Control-Allow-Origin');
    header_remove('Access-Control-Allow-Methods');
    header_remove('Access-Control-Allow-Headers');
    header_remove('Access-Control-Allow-Credentials');
    
    // Get allowed origins from environment or use defaults
    $allowedOrigins = array_filter(array_map('trim', explode(',', 
        getenv('CORS_ALLOWED_ORIGINS') ?: 'http://localhost:5173,http://localhost:3000,http://127.0.0.1:5173'
    )));
    
    $origin = $_SERVER['HTTP_ORIGIN'] ?? '';
    
    // Check if the request origin is allowed
    if (in_array($origin, $allowedOrigins, true)) {
        header("Access-Control-Allow-Origin: $origin");
    } elseif (empty($origin)) {
        // For same-origin requests or tools like Postman
        header("Access-Control-Allow-Origin: http://localhost:5173");
    }
    
    // CORS headers
    header("Access-Control-Allow-Credentials: true");
    header("Access-Control-Max-Age: 86400");
    header("Access-Control-Allow-Headers: Content-Type, Authorization, X-Requested-With, Accept, Origin");
    header("Access-Control-Allow-Methods: GET, POST, PUT, PATCH, DELETE, OPTIONS");
    
    // Security headers
    header("X-Content-Type-Options: nosniff");
    header("X-Frame-Options: DENY");
    header("X-XSS-Protection: 1; mode=block");
    header("Referrer-Policy: strict-origin-when-cross-origin");
    header("Content-Security-Policy: default-src 'self'");
    
    // Handle preflight requests immediately
    if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
        http_response_code(204); // No Content is more appropriate for preflight
        exit(0);
    }
    
    // Set content type for API responses
    header("Content-Type: application/json; charset=UTF-8");
}

/**
 * Simple rate limiting using file-based storage (for small apps)
 * For production, use Redis or Memcached
 */
function checkRateLimit($identifier = null, $maxRequests = 60, $windowSeconds = 60) {
    $identifier = $identifier ?: ($_SERVER['REMOTE_ADDR'] ?? 'unknown');
    $rateLimitFile = sys_get_temp_dir() . '/rate_limit_' . md5($identifier) . '.json';
    
    $data = [];
    if (file_exists($rateLimitFile)) {
        $content = file_get_contents($rateLimitFile);
        $data = json_decode($content, true) ?: [];
    }
    
    $now = time();
    $windowStart = $now - $windowSeconds;
    
    // Remove old entries
    $data = array_filter($data, fn($timestamp) => $timestamp > $windowStart);
    
    // Check if rate limit exceeded
    if (count($data) >= $maxRequests) {
        http_response_code(429);
        echo json_encode([
            'success' => false,
            'message' => 'Too many requests. Please try again later.',
            'retry_after' => $windowSeconds
        ]);
        exit();
    }
    
    // Add current request
    $data[] = $now;
    file_put_contents($rateLimitFile, json_encode($data));
    
    // Add rate limit headers
    header("X-RateLimit-Limit: $maxRequests");
    header("X-RateLimit-Remaining: " . ($maxRequests - count($data)));
    header("X-RateLimit-Reset: " . ($windowStart + $windowSeconds));
}
