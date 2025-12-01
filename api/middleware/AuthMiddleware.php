<?php
/**
 * Authentication Middleware
 * Campus Event Management System
 */

require_once __DIR__ . '/../utils/JWT.php';
require_once __DIR__ . '/../config/database.php';

class AuthMiddleware {
    private $db;
    private $user = null;

    public function __construct() {
        $database = new Database();
        $this->db = $database->getConnection();
    }

    /**
     * Authenticate user from JWT token
     */
    public function authenticate() {
        $token = JWT::getTokenFromHeader();

        if (!$token) {
            $this->sendError('Access denied. No token provided.', 401);
            return false;
        }

        $decoded = JWT::validate($token);

        if (!$decoded) {
            $this->sendError('Invalid or expired token.', 401);
            return false;
        }

        // Check if it's a refresh token (shouldn't be used for auth)
        if (isset($decoded['type']) && $decoded['type'] === 'refresh') {
            $this->sendError('Invalid token type.', 401);
            return false;
        }

        // Verify user exists and is active
        $stmt = $this->db->prepare("SELECT id, student_id, email, name, role, avatar, points, is_active FROM users WHERE id = ?");
        $stmt->execute([$decoded['user_id']]);
        $user = $stmt->fetch();

        if (!$user || !$user['is_active']) {
            $this->sendError('User not found or inactive.', 401);
            return false;
        }

        $this->user = $user;
        return true;
    }

    /**
     * Get authenticated user
     */
    public function getUser() {
        return $this->user;
    }

    /**
     * Check if user has specific role(s)
     */
    public function hasRole($roles) {
        if (!$this->user) {
            return false;
        }

        if (is_string($roles)) {
            $roles = [$roles];
        }

        return in_array($this->user['role'], $roles);
    }

    /**
     * Require specific role(s)
     */
    public function requireRole($roles) {
        if (!$this->authenticate()) {
            return false;
        }

        if (!$this->hasRole($roles)) {
            $this->sendError('Access denied. Insufficient permissions.', 403);
            return false;
        }

        return true;
    }

    /**
     * Check if user is admin (super_admin or org_admin)
     */
    public function isAdmin() {
        return $this->hasRole([ROLE_SUPER_ADMIN, ROLE_ORG_ADMIN]);
    }

    /**
     * Check if user is super admin
     */
    public function isSuperAdmin() {
        return $this->hasRole([ROLE_SUPER_ADMIN]);
    }

    /**
     * Check if user can manage events (super_admin, org_admin, faculty)
     */
    public function canManageEvents() {
        return $this->hasRole([ROLE_SUPER_ADMIN, ROLE_ORG_ADMIN, ROLE_FACULTY]);
    }

    /**
     * Check if user can create events (super_admin, org_admin, faculty - NOT students)
     */
    public function canCreateEvents() {
        return $this->hasRole([ROLE_SUPER_ADMIN, ROLE_ORG_ADMIN, ROLE_FACULTY]);
    }

    /**
     * Check if user can approve events (super_admin only)
     */
    public function canApproveEvents() {
        return $this->hasRole([ROLE_SUPER_ADMIN]);
    }

    /**
     * Check if user can scan QR/mark attendance (super_admin, org_admin, faculty)
     */
    public function canScanAttendance() {
        return $this->hasRole([ROLE_SUPER_ADMIN, ROLE_ORG_ADMIN, ROLE_FACULTY]);
    }

    /**
     * Check if user can register for events (faculty, student)
     */
    public function canRegisterForEvents() {
        return $this->hasRole([ROLE_FACULTY, ROLE_STUDENT]);
    }

    /**
     * Check if user can view analytics
     */
    public function canViewAnalytics() {
        return $this->hasRole([ROLE_SUPER_ADMIN, ROLE_ORG_ADMIN, ROLE_FACULTY]);
    }

    /**
     * Check if user can generate certificates (super_admin, org_admin)
     */
    public function canGenerateCertificates() {
        return $this->hasRole([ROLE_SUPER_ADMIN, ROLE_ORG_ADMIN]);
    }

    /**
     * Check if user can manage users (super_admin only)
     */
    public function canManageUsers() {
        return $this->hasRole([ROLE_SUPER_ADMIN]);
    }

    /**
     * Check if user can create organizations (super_admin only)
     */
    public function canCreateOrganizations() {
        return $this->hasRole([ROLE_SUPER_ADMIN]);
    }

    /**
     * Optional authentication (doesn't fail if no token)
     */
    public function optionalAuth() {
        $token = JWT::getTokenFromHeader();

        if (!$token) {
            return true; // No token is fine for optional auth
        }

        $decoded = JWT::validate($token);

        if ($decoded && !isset($decoded['type'])) {
            $stmt = $this->db->prepare("SELECT id, student_id, email, name, role, avatar, points, is_active FROM users WHERE id = ?");
            $stmt->execute([$decoded['user_id']]);
            $user = $stmt->fetch();

            if ($user && $user['is_active']) {
                $this->user = $user;
            }
        }

        return true;
    }

    /**
     * Send error response
     */
    private function sendError($message, $code = 401) {
        http_response_code($code);
        echo json_encode([
            'success' => false,
            'message' => $message
        ]);
        exit();
    }
}

/**
 * Helper function to quickly authenticate
 */
function authenticate() {
    $auth = new AuthMiddleware();
    if (!$auth->authenticate()) {
        exit();
    }
    return $auth;
}

/**
 * Helper function to require specific role
 */
function requireRole($roles) {
    $auth = new AuthMiddleware();
    if (!$auth->requireRole($roles)) {
        exit();
    }
    return $auth;
}

