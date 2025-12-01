<?php
/**
 * Input Validator
 * Campus Event Management System
 */

class Validator {
    private $data;
    private $errors = [];

    public function __construct($data) {
        $this->data = $data;
    }

    /**
     * Validate required field
     */
    public function required($field, $message = null) {
        if (!isset($this->data[$field]) || trim($this->data[$field]) === '') {
            $this->errors[$field] = $message ?? "$field is required";
        }
        return $this;
    }

    /**
     * Validate email format
     */
    public function email($field, $message = null) {
        if (isset($this->data[$field]) && !filter_var($this->data[$field], FILTER_VALIDATE_EMAIL)) {
            $this->errors[$field] = $message ?? "Invalid email format";
        }
        return $this;
    }

    /**
     * Validate minimum length
     */
    public function minLength($field, $length, $message = null) {
        if (isset($this->data[$field]) && strlen($this->data[$field]) < $length) {
            $this->errors[$field] = $message ?? "$field must be at least $length characters";
        }
        return $this;
    }

    /**
     * Validate maximum length
     */
    public function maxLength($field, $length, $message = null) {
        if (isset($this->data[$field]) && strlen($this->data[$field]) > $length) {
            $this->errors[$field] = $message ?? "$field must not exceed $length characters";
        }
        return $this;
    }

    /**
     * Validate regex pattern
     */
    public function pattern($field, $pattern, $message = null) {
        if (isset($this->data[$field]) && !preg_match($pattern, $this->data[$field])) {
            $this->errors[$field] = $message ?? "$field format is invalid";
        }
        return $this;
    }

    /**
     * Validate numeric value
     */
    public function numeric($field, $message = null) {
        if (isset($this->data[$field]) && !is_numeric($this->data[$field])) {
            $this->errors[$field] = $message ?? "$field must be a number";
        }
        return $this;
    }

    /**
     * Validate integer value
     */
    public function integer($field, $message = null) {
        if (isset($this->data[$field]) && !filter_var($this->data[$field], FILTER_VALIDATE_INT)) {
            $this->errors[$field] = $message ?? "$field must be an integer";
        }
        return $this;
    }

    /**
     * Validate minimum value
     */
    public function min($field, $value, $message = null) {
        if (isset($this->data[$field]) && $this->data[$field] < $value) {
            $this->errors[$field] = $message ?? "$field must be at least $value";
        }
        return $this;
    }

    /**
     * Validate maximum value
     */
    public function max($field, $value, $message = null) {
        if (isset($this->data[$field]) && $this->data[$field] > $value) {
            $this->errors[$field] = $message ?? "$field must not exceed $value";
        }
        return $this;
    }

    /**
     * Validate date format
     */
    public function date($field, $format = 'Y-m-d H:i:s', $message = null) {
        if (isset($this->data[$field])) {
            $d = DateTime::createFromFormat($format, $this->data[$field]);
            if (!$d || $d->format($format) !== $this->data[$field]) {
                $this->errors[$field] = $message ?? "Invalid date format for $field";
            }
        }
        return $this;
    }

    /**
     * Validate value is in array
     */
    public function in($field, $values, $message = null) {
        if (isset($this->data[$field]) && !in_array($this->data[$field], $values)) {
            $this->errors[$field] = $message ?? "Invalid value for $field";
        }
        return $this;
    }

    /**
     * Validate password confirmation
     */
    public function confirmed($field, $confirmField = null, $message = null) {
        $confirmField = $confirmField ?? $field . '_confirmation';
        if (isset($this->data[$field]) && isset($this->data[$confirmField])) {
            if ($this->data[$field] !== $this->data[$confirmField]) {
                $this->errors[$field] = $message ?? "Password confirmation does not match";
            }
        }
        return $this;
    }

    /**
     * Validate student ID format
     * Accepts various formats: 2024-12345, 202412345, STU-2024-001, etc.
     */
    public function studentId($field, $message = null) {
        if (isset($this->data[$field]) && !empty($this->data[$field])) {
            // More flexible pattern: allows letters, numbers, and hyphens
            // Minimum 4 characters, maximum 20
            $value = $this->data[$field];
            if (!preg_match('/^[A-Za-z0-9\-]{4,20}$/', $value)) {
                $this->errors[$field] = $message ?? "Invalid student ID format (use letters, numbers, or hyphens, 4-20 characters)";
            }
        }
        return $this;
    }

    /**
     * Validate school email domain
     */
    public function schoolEmail($field, $message = null) {
        if (isset($this->data[$field])) {
            $domain = defined('SCHOOL_EMAIL_DOMAIN') ? SCHOOL_EMAIL_DOMAIN : 'edu.ph';
            $emailDomain = substr(strrchr($this->data[$field], "@"), 1);
            if (!str_ends_with($emailDomain, $domain)) {
                $this->errors[$field] = $message ?? "Please use a valid school email address";
            }
        }
        return $this;
    }

    /**
     * Custom validation callback
     */
    public function custom($field, $callback, $message = null) {
        if (isset($this->data[$field]) && !$callback($this->data[$field])) {
            $this->errors[$field] = $message ?? "Validation failed for $field";
        }
        return $this;
    }

    /**
     * Check if validation passed
     */
    public function passes() {
        return empty($this->errors);
    }

    /**
     * Check if validation failed
     */
    public function fails() {
        return !empty($this->errors);
    }

    /**
     * Get validation errors
     */
    public function errors() {
        return $this->errors;
    }

    /**
     * Get first error message
     */
    public function firstError() {
        return reset($this->errors);
    }

    /**
     * Validate and return result or send error response
     */
    public function validate() {
        if ($this->fails()) {
            Response::validationError($this->errors);
        }
        return true;
    }

    /**
     * Get validated data
     */
    public function validated($fields = null) {
        if ($fields === null) {
            return $this->data;
        }
        
        return array_intersect_key($this->data, array_flip($fields));
    }

    /**
     * Sanitize string input
     */
    public static function sanitize($value) {
        return htmlspecialchars(trim($value), ENT_QUOTES, 'UTF-8');
    }

    /**
     * Sanitize array of inputs
     */
    public static function sanitizeArray($data) {
        $sanitized = [];
        foreach ($data as $key => $value) {
            if (is_array($value)) {
                $sanitized[$key] = self::sanitizeArray($value);
            } else {
                $sanitized[$key] = self::sanitize($value);
            }
        }
        return $sanitized;
    }
}

