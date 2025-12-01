import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

/**
 * Protected Route Component
 * Handles authentication and role-based access control
 * 
 * @param {string[]} allowedRoles - Array of roles allowed to access this route
 * @param {string} redirectTo - Where to redirect if access denied (default: /dashboard)
 * @param {boolean} requireAuth - Whether authentication is required (default: true)
 */
const ProtectedRoute = ({ 
  allowedRoles, 
  redirectTo = '/dashboard',
  requireAuth = true 
}) => {
  const { isAuthenticated, user, loading } = useAuth();
  const location = useLocation();

  // Show nothing while loading
  if (loading) {
    return (
      <div className="loading-screen">
        <div className="spinner"></div>
      </div>
    );
  }

  // Redirect to login if not authenticated and auth is required
  if (requireAuth && !isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  // Check role-based access
  if (allowedRoles && allowedRoles.length > 0) {
    if (!user || !allowedRoles.includes(user.role)) {
      // Redirect to appropriate page based on role
      if (user?.role === 'student') {
        return <Navigate to="/events" replace />;
      }
      return <Navigate to={redirectTo} replace />;
    }
  }

  return <Outlet />;
};

/**
 * Component to conditionally render content based on permissions
 */
export const CanAccess = ({ 
  roles, 
  permissions, 
  children, 
  fallback = null 
}) => {
  const { user, hasRole } = useAuth();

  if (!user) return fallback;

  // Check roles
  if (roles && roles.length > 0) {
    if (!hasRole(roles)) return fallback;
  }

  // Check permissions (permission functions from AuthContext)
  if (permissions && typeof permissions === 'function') {
    if (!permissions()) return fallback;
  }

  return children;
};

export default ProtectedRoute;
