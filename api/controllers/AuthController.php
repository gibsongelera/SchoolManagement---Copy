<?php
/**
 * Authentication Controller
 * Campus Event Management System
 */

class AuthController {
    private $db;

    public function __construct($db) {
        $this->db = $db;
    }

    /**
     * User Login
     */
    public function login() {
        $data = json_decode(file_get_contents('php://input'), true);

        $validator = new Validator($data);
        $validator->required('email')->email('email')
                  ->required('password');
        
        if ($validator->fails()) {
            Response::validationError($validator->errors());
        }

        // Find user by email
        $stmt = $this->db->prepare("
            SELECT id, student_id, email, password, name, role, avatar, points, is_active, email_verified 
            FROM users WHERE email = ?
        ");
        $stmt->execute([$data['email']]);
        $user = $stmt->fetch();

        if (!$user || !password_verify($data['password'], $user['password'])) {
            Response::error('Invalid email or password', 401);
        }

        if (!$user['is_active']) {
            Response::error('Your account has been deactivated', 403);
        }

        // Generate tokens
        $payload = [
            'user_id' => $user['id'],
            'email' => $user['email'],
            'role' => $user['role']
        ];

        $accessToken = JWT::generate($payload);
        $refreshToken = JWT::generateRefreshToken(['user_id' => $user['id']]);

        // Remove password from response
        unset($user['password']);

        // Log activity
        $this->logActivity($user['id'], 'login', 'user', $user['id']);

        Response::success([
            'user' => $user,
            'access_token' => $accessToken,
            'refresh_token' => $refreshToken,
            'token_type' => 'Bearer',
            'expires_in' => JWT_EXPIRY
        ], 'Login successful');
    }

    /**
     * User Registration
     */
    public function register() {
        $data = json_decode(file_get_contents('php://input'), true);

        $validator = new Validator($data);
        $validator->required('name')->minLength('name', 2)->maxLength('name', 100)
                  ->required('email')->email('email')
                  ->required('password')->minLength('password', 8)
                  ->confirmed('password');

        // Optional student ID validation
        if (!empty($data['student_id'])) {
            $validator->studentId('student_id');
        }

        if ($validator->fails()) {
            Response::validationError($validator->errors());
        }

        // Check if email already exists
        $stmt = $this->db->prepare("SELECT id FROM users WHERE email = ?");
        $stmt->execute([$data['email']]);
        if ($stmt->fetch()) {
            Response::error('Email already registered', 409);
        }

        // Check if student ID already exists
        if (!empty($data['student_id'])) {
            $stmt = $this->db->prepare("SELECT id FROM users WHERE student_id = ?");
            $stmt->execute([$data['student_id']]);
            if ($stmt->fetch()) {
                Response::error('Student ID already registered', 409);
            }
        }

        // Hash password
        $hashedPassword = password_hash($data['password'], PASSWORD_DEFAULT);

        // Determine role based on email domain or explicit role
        $role = ROLE_STUDENT;
        if (!empty($data['role']) && in_array($data['role'], [ROLE_FACULTY, ROLE_STUDENT])) {
            $role = $data['role'];
        }

        // Insert user
        $stmt = $this->db->prepare("
            INSERT INTO users (student_id, email, password, name, role, department, phone)
            VALUES (?, ?, ?, ?, ?, ?, ?)
        ");

        $stmt->execute([
            $data['student_id'] ?? null,
            $data['email'],
            $hashedPassword,
            $data['name'],
            $role,
            $data['department'] ?? null,
            $data['phone'] ?? null
        ]);

        $userId = $this->db->lastInsertId();

        // Award first registration badge if applicable
        $this->checkAndAwardBadges($userId);

        // Get created user
        $stmt = $this->db->prepare("
            SELECT id, student_id, email, name, role, avatar, points, created_at
            FROM users WHERE id = ?
        ");
        $stmt->execute([$userId]);
        $user = $stmt->fetch();

        // Generate tokens
        $payload = [
            'user_id' => $user['id'],
            'email' => $user['email'],
            'role' => $user['role']
        ];

        $accessToken = JWT::generate($payload);
        $refreshToken = JWT::generateRefreshToken(['user_id' => $user['id']]);

        // Log activity
        $this->logActivity($userId, 'register', 'user', $userId);

        // Create welcome notification
        $this->createNotification($userId, 'system', 'Welcome to ' . APP_NAME, 
            'Your account has been created successfully. Start exploring events!');

        Response::created([
            'user' => $user,
            'access_token' => $accessToken,
            'refresh_token' => $refreshToken,
            'token_type' => 'Bearer',
            'expires_in' => JWT_EXPIRY
        ], 'Registration successful');
    }

    /**
     * Refresh Access Token
     */
    public function refresh() {
        $data = json_decode(file_get_contents('php://input'), true);

        if (empty($data['refresh_token'])) {
            Response::error('Refresh token is required', 400);
        }

        $decoded = JWT::validate($data['refresh_token']);

        if (!$decoded || !isset($decoded['type']) || $decoded['type'] !== 'refresh') {
            Response::error('Invalid refresh token', 401);
        }

        // Get user
        $stmt = $this->db->prepare("
            SELECT id, email, role, is_active FROM users WHERE id = ?
        ");
        $stmt->execute([$decoded['user_id']]);
        $user = $stmt->fetch();

        if (!$user || !$user['is_active']) {
            Response::error('User not found or inactive', 401);
        }

        // Generate new access token
        $payload = [
            'user_id' => $user['id'],
            'email' => $user['email'],
            'role' => $user['role']
        ];

        $accessToken = JWT::generate($payload);

        Response::success([
            'access_token' => $accessToken,
            'token_type' => 'Bearer',
            'expires_in' => JWT_EXPIRY
        ], 'Token refreshed');
    }

    /**
     * Logout
     */
    public function logout() {
        $auth = authenticate();
        $user = $auth->getUser();

        // Log activity
        $this->logActivity($user['id'], 'logout', 'user', $user['id']);

        Response::success(null, 'Logged out successfully');
    }

    /**
     * Get Current User
     */
    public function me() {
        $auth = authenticate();
        $user = $auth->getUser();

        // Get additional stats
        $stats = $this->getUserStats($user['id']);

        Response::success([
            'user' => $user,
            'stats' => $stats
        ]);
    }

    /**
     * Update Profile
     */
    public function updateProfile() {
        $auth = authenticate();
        $user = $auth->getUser();

        $data = json_decode(file_get_contents('php://input'), true);

        $validator = new Validator($data);
        if (isset($data['name'])) {
            $validator->minLength('name', 2)->maxLength('name', 100);
        }
        if (isset($data['email'])) {
            $validator->email('email');
        }

        if ($validator->fails()) {
            Response::validationError($validator->errors());
        }

        // Check if email is being changed and not taken
        if (!empty($data['email']) && $data['email'] !== $user['email']) {
            $stmt = $this->db->prepare("SELECT id FROM users WHERE email = ? AND id != ?");
            $stmt->execute([$data['email'], $user['id']]);
            if ($stmt->fetch()) {
                Response::error('Email already in use', 409);
            }
        }

        // Build update query dynamically
        $updates = [];
        $params = [];
        $allowedFields = ['name', 'email', 'phone', 'department', 'avatar'];

        foreach ($allowedFields as $field) {
            if (isset($data[$field])) {
                $updates[] = "$field = ?";
                $params[] = $data[$field];
            }
        }

        if (empty($updates)) {
            Response::error('No valid fields to update', 400);
        }

        $params[] = $user['id'];
        $stmt = $this->db->prepare("UPDATE users SET " . implode(', ', $updates) . " WHERE id = ?");
        $stmt->execute($params);

        // Get updated user
        $stmt = $this->db->prepare("
            SELECT id, student_id, email, name, role, avatar, points, department, phone
            FROM users WHERE id = ?
        ");
        $stmt->execute([$user['id']]);
        $updatedUser = $stmt->fetch();

        Response::success($updatedUser, 'Profile updated successfully');
    }

    /**
     * Update Password
     */
    public function updatePassword() {
        $auth = authenticate();
        $user = $auth->getUser();

        $data = json_decode(file_get_contents('php://input'), true);

        $validator = new Validator($data);
        $validator->required('current_password')
                  ->required('new_password')->minLength('new_password', 8)
                  ->confirmed('new_password');

        if ($validator->fails()) {
            Response::validationError($validator->errors());
        }

        // Verify current password
        $stmt = $this->db->prepare("SELECT password FROM users WHERE id = ?");
        $stmt->execute([$user['id']]);
        $userData = $stmt->fetch();

        if (!password_verify($data['current_password'], $userData['password'])) {
            Response::error('Current password is incorrect', 400);
        }

        // Update password
        $hashedPassword = password_hash($data['new_password'], PASSWORD_DEFAULT);
        $stmt = $this->db->prepare("UPDATE users SET password = ? WHERE id = ?");
        $stmt->execute([$hashedPassword, $user['id']]);

        // Log activity
        $this->logActivity($user['id'], 'password_change', 'user', $user['id']);

        Response::success(null, 'Password updated successfully');
    }

    /**
     * Forgot Password
     */
    public function forgotPassword() {
        $data = json_decode(file_get_contents('php://input'), true);

        $validator = new Validator($data);
        $validator->required('email')->email('email');

        if ($validator->fails()) {
            Response::validationError($validator->errors());
        }

        // Find user
        $stmt = $this->db->prepare("SELECT id, email, name FROM users WHERE email = ?");
        $stmt->execute([$data['email']]);
        $user = $stmt->fetch();

        // Always return success to prevent email enumeration
        if ($user) {
            // Generate reset token
            $token = bin2hex(random_bytes(32));
            $expires = date('Y-m-d H:i:s', strtotime('+1 hour'));

            $stmt = $this->db->prepare("
                UPDATE users SET reset_token = ?, reset_token_expires = ? WHERE id = ?
            ");
            $stmt->execute([$token, $expires, $user['id']]);

            // TODO: Send email with reset link
            // In production, this should send an email instead of logging
            // The token is stored in the database and will be used when user clicks the reset link
        }

        Response::success(null, 'If your email exists in our system, you will receive a password reset link');
    }

    /**
     * Reset Password
     */
    public function resetPassword() {
        $data = json_decode(file_get_contents('php://input'), true);

        $validator = new Validator($data);
        $validator->required('token')
                  ->required('password')->minLength('password', 8)
                  ->confirmed('password');

        if ($validator->fails()) {
            Response::validationError($validator->errors());
        }

        // Find user by token
        $stmt = $this->db->prepare("
            SELECT id FROM users 
            WHERE reset_token = ? AND reset_token_expires > NOW()
        ");
        $stmt->execute([$data['token']]);
        $user = $stmt->fetch();

        if (!$user) {
            Response::error('Invalid or expired reset token', 400);
        }

        // Update password and clear token
        $hashedPassword = password_hash($data['password'], PASSWORD_DEFAULT);
        $stmt = $this->db->prepare("
            UPDATE users SET password = ?, reset_token = NULL, reset_token_expires = NULL WHERE id = ?
        ");
        $stmt->execute([$hashedPassword, $user['id']]);

        Response::success(null, 'Password reset successful');
    }

    /**
     * Get user statistics
     */
    private function getUserStats($userId) {
        // Events registered
        $stmt = $this->db->prepare("SELECT COUNT(*) as count FROM event_registrations WHERE user_id = ?");
        $stmt->execute([$userId]);
        $registered = $stmt->fetch()['count'];

        // Events attended
        $stmt = $this->db->prepare("SELECT COUNT(*) as count FROM attendance_logs WHERE user_id = ?");
        $stmt->execute([$userId]);
        $attended = $stmt->fetch()['count'];

        // Badges earned
        $stmt = $this->db->prepare("SELECT COUNT(*) as count FROM user_badges WHERE user_id = ?");
        $stmt->execute([$userId]);
        $badges = $stmt->fetch()['count'];

        // Feedback given
        $stmt = $this->db->prepare("SELECT COUNT(*) as count FROM feedback WHERE user_id = ?");
        $stmt->execute([$userId]);
        $feedback = $stmt->fetch()['count'];

        return [
            'events_registered' => (int)$registered,
            'events_attended' => (int)$attended,
            'badges_earned' => (int)$badges,
            'feedback_given' => (int)$feedback
        ];
    }

    /**
     * Log user activity
     */
    private function logActivity($userId, $action, $entityType, $entityId, $details = null) {
        $stmt = $this->db->prepare("
            INSERT INTO activity_logs (user_id, action, entity_type, entity_id, details, ip_address, user_agent)
            VALUES (?, ?, ?, ?, ?, ?, ?)
        ");
        $stmt->execute([
            $userId,
            $action,
            $entityType,
            $entityId,
            $details ? json_encode($details) : null,
            $_SERVER['REMOTE_ADDR'] ?? null,
            $_SERVER['HTTP_USER_AGENT'] ?? null
        ]);
    }

    /**
     * Create notification
     */
    private function createNotification($userId, $type, $title, $message, $link = null, $data = null) {
        $stmt = $this->db->prepare("
            INSERT INTO notifications (user_id, type, title, message, link, data)
            VALUES (?, ?, ?, ?, ?, ?)
        ");
        $stmt->execute([
            $userId,
            $type,
            $title,
            $message,
            $link,
            $data ? json_encode($data) : null
        ]);
    }

    /**
     * Check and award badges
     */
    private function checkAndAwardBadges($userId) {
        // This will be expanded in the gamification module
    }
}

