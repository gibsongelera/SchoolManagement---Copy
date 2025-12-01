import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import api from '../services/api';
import toast from 'react-hot-toast';

const AuthContext = createContext(null);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  // Check for existing token on mount
  useEffect(() => {
    const initAuth = async () => {
      const token = localStorage.getItem('access_token');
      if (token) {
        try {
          const response = await api.get('/auth/me');
          setUser(response.data.data.user);
          setIsAuthenticated(true);
        } catch (error) {
          localStorage.removeItem('access_token');
          localStorage.removeItem('refresh_token');
        }
      }
      setLoading(false);
    };

    initAuth();
  }, []);

  const login = async (email, password) => {
    try {
      const response = await api.post('/auth/login', { email, password });
      const { user, access_token, refresh_token } = response.data.data;
      
      localStorage.setItem('access_token', access_token);
      localStorage.setItem('refresh_token', refresh_token);
      
      setUser(user);
      setIsAuthenticated(true);
      toast.success('Welcome back!');
      
      return { success: true, user };
    } catch (error) {
      // Console log for easier debugging
      // Shows full error response from API (status, message, payload)
      console.error('Login error:', {
        url: '/auth/login',
        status: error.response?.status,
        data: error.response?.data,
        message: error.message
      });

      const message = error.response?.data?.message || 'Login failed';
      toast.error(message);
      return { success: false, message };
    }
  };

  const register = async (userData) => {
    try {
      const response = await api.post('/auth/register', userData);
      const { user, access_token, refresh_token } = response.data.data;
      
      localStorage.setItem('access_token', access_token);
      localStorage.setItem('refresh_token', refresh_token);
      
      setUser(user);
      setIsAuthenticated(true);
      toast.success('Registration successful!');
      
      return { success: true, user };
    } catch (error) {
      console.error('Registration error:', {
        url: '/auth/register',
        status: error.response?.status,
        data: error.response?.data,
        message: error.message
      });

      const message = error.response?.data?.message || 'Registration failed';
      toast.error(message);
      return { success: false, message, errors: error.response?.data?.errors };
    }
  };

  const logout = useCallback(async () => {
    try {
      await api.post('/auth/logout');
    } catch (error) {
      // Ignore logout errors
    } finally {
      localStorage.removeItem('access_token');
      localStorage.removeItem('refresh_token');
      setUser(null);
      setIsAuthenticated(false);
      toast.success('Logged out successfully');
    }
  }, []);

  const updateProfile = async (data) => {
    try {
      const response = await api.put('/auth/profile', data);
      setUser(response.data.data);
      toast.success('Profile updated successfully');
      return { success: true };
    } catch (error) {
      const message = error.response?.data?.message || 'Update failed';
      toast.error(message);
      return { success: false, message };
    }
  };

  const updatePassword = async (currentPassword, newPassword, confirmPassword) => {
    try {
      await api.put('/auth/password', {
        current_password: currentPassword,
        new_password: newPassword,
        new_password_confirmation: confirmPassword
      });
      toast.success('Password updated successfully');
      return { success: true };
    } catch (error) {
      const message = error.response?.data?.message || 'Update failed';
      toast.error(message);
      return { success: false, message };
    }
  };

  const refreshUser = async () => {
    try {
      const response = await api.get('/auth/me');
      setUser(response.data.data.user);
    } catch (error) {
      // Ignore refresh errors
    }
  };

  // Role constants
  const ROLES = {
    SUPER_ADMIN: 'super_admin',
    ORG_ADMIN: 'org_admin',
    FACULTY: 'faculty',
    STUDENT: 'student'
  };

  const hasRole = useCallback((roles) => {
    if (!user) return false;
    if (typeof roles === 'string') roles = [roles];
    return roles.includes(user.role);
  }, [user]);

  // Permission helpers matching backend
  const isSuperAdmin = useCallback(() => {
    return hasRole([ROLES.SUPER_ADMIN]);
  }, [hasRole]);

  const isAdmin = useCallback(() => {
    return hasRole([ROLES.SUPER_ADMIN, ROLES.ORG_ADMIN]);
  }, [hasRole]);

  const isFaculty = useCallback(() => {
    return hasRole([ROLES.FACULTY]);
  }, [hasRole]);

  const isStudent = useCallback(() => {
    return hasRole([ROLES.STUDENT]);
  }, [hasRole]);

  // Feature-specific permissions
  const canManageUsers = useCallback(() => {
    return hasRole([ROLES.SUPER_ADMIN]);
  }, [hasRole]);

  const canCreateOrganizations = useCallback(() => {
    return hasRole([ROLES.SUPER_ADMIN]);
  }, [hasRole]);

  const canCreateEvents = useCallback(() => {
    return hasRole([ROLES.SUPER_ADMIN, ROLES.ORG_ADMIN, ROLES.FACULTY]);
  }, [hasRole]);

  const canApproveEvents = useCallback(() => {
    return hasRole([ROLES.SUPER_ADMIN]);
  }, [hasRole]);

  const canManageEvents = useCallback(() => {
    return hasRole([ROLES.SUPER_ADMIN, ROLES.ORG_ADMIN, ROLES.FACULTY]);
  }, [hasRole]);

  const canScanAttendance = useCallback(() => {
    return hasRole([ROLES.SUPER_ADMIN, ROLES.ORG_ADMIN, ROLES.FACULTY]);
  }, [hasRole]);

  const canRegisterForEvents = useCallback(() => {
    return hasRole([ROLES.FACULTY, ROLES.STUDENT]);
  }, [hasRole]);

  const canViewAnalytics = useCallback(() => {
    return hasRole([ROLES.SUPER_ADMIN, ROLES.ORG_ADMIN, ROLES.FACULTY]);
  }, [hasRole]);

  const canGenerateCertificates = useCallback(() => {
    return hasRole([ROLES.SUPER_ADMIN, ROLES.ORG_ADMIN]);
  }, [hasRole]);

  const value = {
    user,
    loading,
    isAuthenticated,
    login,
    register,
    logout,
    updateProfile,
    updatePassword,
    refreshUser,
    // Role helpers
    ROLES,
    hasRole,
    isSuperAdmin,
    isAdmin,
    isFaculty,
    isStudent,
    // Permission helpers
    canManageUsers,
    canCreateOrganizations,
    canCreateEvents,
    canApproveEvents,
    canManageEvents,
    canScanAttendance,
    canRegisterForEvents,
    canViewAnalytics,
    canGenerateCertificates
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

