<?php
/**
 * Settings Controller
 * Campus Event Management System
 */

class SettingsController {
    private $db;

    public function __construct($db) {
        $this->db = $db;
    }

    /**
     * Get settings
     */
    public function index() {
        $auth = new AuthMiddleware();
        $auth->optionalAuth();
        $currentUser = $auth->getUser();

        // Public settings
        $publicKeys = [
            'site_name', 'site_logo', 'school_name', 'school_email_domain',
            'enable_push_notifications', 'maintenance_mode'
        ];

        // Admin-only settings
        $adminKeys = [
            'student_id_pattern', 'points_registration', 'points_attendance',
            'points_feedback', 'max_file_upload_size', 'enable_email_notifications'
        ];

        $keysToFetch = $publicKeys;
        
        if ($currentUser && in_array($currentUser['role'], [ROLE_SUPER_ADMIN, ROLE_ORG_ADMIN])) {
            $keysToFetch = array_merge($keysToFetch, $adminKeys);
        }

        $placeholders = implode(',', array_fill(0, count($keysToFetch), '?'));
        
        $stmt = $this->db->prepare("
            SELECT setting_key, setting_value, setting_type
            FROM settings
            WHERE setting_key IN ($placeholders)
        ");
        $stmt->execute($keysToFetch);
        
        $settings = [];
        while ($row = $stmt->fetch()) {
            $value = $row['setting_value'];
            
            // Cast value based on type
            switch ($row['setting_type']) {
                case 'number':
                    $value = (int)$value;
                    break;
                case 'boolean':
                    $value = $value === 'true' || $value === '1';
                    break;
                case 'json':
                    $value = json_decode($value, true);
                    break;
            }
            
            $settings[$row['setting_key']] = $value;
        }

        Response::success($settings);
    }

    /**
     * Update settings
     */
    public function update() {
        $auth = requireRole([ROLE_SUPER_ADMIN]);

        $data = json_decode(file_get_contents('php://input'), true);

        if (empty($data)) {
            Response::error('No settings provided', 400);
        }

        $allowedKeys = [
            'site_name', 'site_logo', 'school_name', 'school_email_domain',
            'student_id_pattern', 'points_registration', 'points_attendance',
            'points_feedback', 'max_file_upload_size', 'enable_email_notifications',
            'enable_push_notifications', 'maintenance_mode'
        ];

        $updated = [];

        foreach ($data as $key => $value) {
            if (!in_array($key, $allowedKeys)) {
                continue;
            }

            // Determine type
            $type = 'string';
            if (is_int($value) || is_numeric($value)) {
                $type = 'number';
                $value = (string)$value;
            } elseif (is_bool($value)) {
                $type = 'boolean';
                $value = $value ? 'true' : 'false';
            } elseif (is_array($value)) {
                $type = 'json';
                $value = json_encode($value);
            }

            // Update or insert
            $stmt = $this->db->prepare("
                INSERT INTO settings (setting_key, setting_value, setting_type)
                VALUES (?, ?, ?)
                ON DUPLICATE KEY UPDATE setting_value = ?, setting_type = ?
            ");
            $stmt->execute([$key, $value, $type, $value, $type]);
            
            $updated[$key] = $value;
        }

        Response::success($updated, 'Settings updated successfully');
    }

    /**
     * Get single setting
     */
    public function get($key) {
        $stmt = $this->db->prepare("SELECT * FROM settings WHERE setting_key = ?");
        $stmt->execute([$key]);
        $setting = $stmt->fetch();

        if (!$setting) {
            Response::notFound('Setting not found');
        }

        $value = $setting['setting_value'];
        
        switch ($setting['setting_type']) {
            case 'number':
                $value = (int)$value;
                break;
            case 'boolean':
                $value = $value === 'true' || $value === '1';
                break;
            case 'json':
                $value = json_decode($value, true);
                break;
        }

        Response::success(['key' => $key, 'value' => $value]);
    }
}

