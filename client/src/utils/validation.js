/**
 * Frontend Validation Utilities
 * Campus Event Management System
 */

/**
 * Validate email format
 */
export const isValidEmail = (email) => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};

/**
 * Validate password strength
 * At least 8 characters, one uppercase, one lowercase, one number
 */
export const isStrongPassword = (password) => {
  if (password.length < 8) return false;
  
  const hasUppercase = /[A-Z]/.test(password);
  const hasLowercase = /[a-z]/.test(password);
  const hasNumber = /[0-9]/.test(password);
  
  return hasUppercase && hasLowercase && hasNumber;
};

/**
 * Get password strength message
 */
export const getPasswordStrengthMessage = (password) => {
  if (password.length < 8) {
    return 'Password must be at least 8 characters';
  }
  
  const issues = [];
  if (!/[A-Z]/.test(password)) issues.push('one uppercase letter');
  if (!/[a-z]/.test(password)) issues.push('one lowercase letter');
  if (!/[0-9]/.test(password)) issues.push('one number');
  
  if (issues.length > 0) {
    return `Password must contain ${issues.join(', ')}`;
  }
  
  return '';
};

/**
 * Validate student ID format
 */
export const isValidStudentId = (studentId) => {
  // Accepts: letters, numbers, hyphens, 4-20 characters
  const studentIdRegex = /^[A-Za-z0-9\-]{4,20}$/;
  return studentIdRegex.test(studentId);
};

/**
 * Validate URL format
 */
export const isValidUrl = (url) => {
  try {
    new URL(url);
    return true;
  } catch {
    return false;
  }
};

/**
 * Validate date is not in the past
 */
export const isDateInFuture = (date) => {
  const inputDate = new Date(date);
  const now = new Date();
  return inputDate > now;
};

/**
 * Validate date range
 */
export const isValidDateRange = (startDate, endDate) => {
  const start = new Date(startDate);
  const end = new Date(endDate);
  return end > start;
};

/**
 * Validate file size
 */
export const isValidFileSize = (file, maxSizeMB = 5) => {
  const maxBytes = maxSizeMB * 1024 * 1024;
  return file.size <= maxBytes;
};

/**
 * Validate file type
 */
export const isValidFileType = (file, allowedTypes = []) => {
  return allowedTypes.includes(file.type);
};

/**
 * Validate image file
 */
export const isValidImage = (file, maxSizeMB = 5) => {
  const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/gif'];
  return isValidFileType(file, allowedTypes) && isValidFileSize(file, maxSizeMB);
};

/**
 * Sanitize string input (remove HTML tags)
 */
export const sanitizeString = (str) => {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
};

/**
 * Validate phone number (basic)
 */
export const isValidPhone = (phone) => {
  // Basic phone validation: 10-15 digits, optional + at start
  const phoneRegex = /^\+?[0-9]{10,15}$/;
  return phoneRegex.test(phone.replace(/[\s\-()]/g, ''));
};

/**
 * Validate number range
 */
export const isInRange = (value, min, max) => {
  const num = Number(value);
  return !isNaN(num) && num >= min && num <= max;
};

/**
 * Validate required field
 */
export const isRequired = (value) => {
  if (typeof value === 'string') {
    return value.trim().length > 0;
  }
  return value !== null && value !== undefined && value !== '';
};

/**
 * Validate minimum length
 */
export const hasMinLength = (value, minLength) => {
  return value && value.length >= minLength;
};

/**
 * Validate maximum length
 */
export const hasMaxLength = (value, maxLength) => {
  return value && value.length <= maxLength;
};

/**
 * Validate form fields
 * Returns { valid: boolean, errors: object }
 */
export const validateForm = (data, rules) => {
  const errors = {};
  
  Object.keys(rules).forEach(field => {
    const fieldRules = rules[field];
    const value = data[field];
    
    if (fieldRules.required && !isRequired(value)) {
      errors[field] = fieldRules.requiredMessage || `${field} is required`;
      return;
    }
    
    if (fieldRules.minLength && !hasMinLength(value, fieldRules.minLength)) {
      errors[field] = fieldRules.minLengthMessage || 
        `${field} must be at least ${fieldRules.minLength} characters`;
      return;
    }
    
    if (fieldRules.maxLength && !hasMaxLength(value, fieldRules.maxLength)) {
      errors[field] = fieldRules.maxLengthMessage || 
        `${field} must not exceed ${fieldRules.maxLength} characters`;
      return;
    }
    
    if (fieldRules.email && value && !isValidEmail(value)) {
      errors[field] = fieldRules.emailMessage || 'Invalid email format';
      return;
    }
    
    if (fieldRules.custom && value && !fieldRules.custom(value)) {
      errors[field] = fieldRules.customMessage || 'Invalid value';
      return;
    }
  });
  
  return {
    valid: Object.keys(errors).length === 0,
    errors
  };
};

/**
 * Format validation errors for display
 */
export const formatValidationErrors = (errors) => {
  return Object.values(errors).join('; ');
};

/**
 * Debounce function for input validation
 */
export const debounce = (func, wait) => {
  let timeout;
  return function executedFunction(...args) {
    const later = () => {
      clearTimeout(timeout);
      func(...args);
    };
    clearTimeout(timeout);
    timeout = setTimeout(later, wait);
  };
};

export default {
  isValidEmail,
  isStrongPassword,
  getPasswordStrengthMessage,
  isValidStudentId,
  isValidUrl,
  isDateInFuture,
  isValidDateRange,
  isValidFileSize,
  isValidFileType,
  isValidImage,
  sanitizeString,
  isValidPhone,
  isInRange,
  isRequired,
  hasMinLength,
  hasMaxLength,
  validateForm,
  formatValidationErrors,
  debounce
};
