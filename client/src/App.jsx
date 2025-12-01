import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext';

// Layouts
import MainLayout from './layouts/MainLayout';
import AuthLayout from './layouts/AuthLayout';

// Auth Pages
import Login from './pages/auth/Login';
import Register from './pages/auth/Register';
import ForgotPassword from './pages/auth/ForgotPassword';

// Public Pages
import Home from './pages/Home';
import Events from './pages/Events';
import EventDetail from './pages/EventDetail';
import Calendar from './pages/Calendar';
import Leaderboard from './pages/Leaderboard';

// Protected Pages
import Dashboard from './pages/Dashboard';
import Profile from './pages/Profile';
import MyEvents from './pages/MyEvents';
import Certificates from './pages/Certificates';
import Notifications from './pages/Notifications';
import QRScanner from './pages/QRScanner';
import EventChatPage from './pages/EventChatPage';

// Admin Pages
import AdminDashboard from './pages/admin/AdminDashboard';
import ManageEvents from './pages/admin/ManageEvents';
import ManageUsers from './pages/admin/ManageUsers';
import ManageOrganizations from './pages/admin/ManageOrganizations';
import CreateEvent from './pages/admin/CreateEvent';
import EventAnalytics from './pages/admin/EventAnalytics';
import Announcements from './pages/admin/Announcements';

// Components
import ProtectedRoute from './components/ProtectedRoute';
import LoadingScreen from './components/LoadingScreen';

/*
 * Role-based Access Control:
 * 
 * | Feature              | Super Admin | Org Admin | Faculty | Student |
 * |---------------------|-------------|-----------|---------|---------|
 * | Manage all users    | Yes         | No        | No      | No      |
 * | Create organizations| Yes         | No        | No      | No      |
 * | Create events       | Yes         | Yes       | Yes*    | No      |
 * | Approve events      | Yes         | No        | No      | No      |
 * | Scan QR attendance  | Yes         | Yes       | Yes     | No      |
 * | Register for events | No          | No        | Yes     | Yes     |
 * | View analytics      | Yes         | Yes       | Yes(own)| No      |
 * | Generate certificates| Yes        | Yes       | No      | No      |
 * 
 * *Faculty events require admin approval
 */

function App() {
  const { loading } = useAuth();

  if (loading) {
    return <LoadingScreen />;
  }

  return (
    <Routes>
      {/* Auth Routes - Not logged in */}
      <Route element={<AuthLayout />}>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
      </Route>

      {/* Main Layout */}
      <Route element={<MainLayout />}>
        {/* Public Routes - Anyone can access */}
        <Route path="/" element={<Home />} />
        <Route path="/events" element={<Events />} />
        <Route path="/events/:id" element={<EventDetail />} />
        <Route path="/calendar" element={<Calendar />} />
        <Route path="/leaderboard" element={<Leaderboard />} />

        {/* Protected Routes - Any authenticated user */}
        <Route element={<ProtectedRoute />}>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/notifications" element={<Notifications />} />
        </Route>

        {/* Student & Faculty - Can register for events */}
        <Route element={<ProtectedRoute allowedRoles={['faculty', 'student']} />}>
          <Route path="/my-events" element={<MyEvents />} />
          <Route path="/events/:id/chat" element={<EventChatPage />} />
        </Route>

        {/* Faculty & Above - Can view certificates */}
        <Route element={<ProtectedRoute allowedRoles={['super_admin', 'org_admin', 'faculty', 'student']} />}>
          <Route path="/certificates" element={<Certificates />} />
        </Route>

        {/* QR Scanner - Super Admin, Org Admin, Faculty only */}
        <Route element={<ProtectedRoute allowedRoles={['super_admin', 'org_admin', 'faculty']} />}>
          <Route path="/scan" element={<QRScanner />} />
        </Route>

        {/* Admin Panel - Super Admin, Org Admin, Faculty */}
        <Route element={<ProtectedRoute allowedRoles={['super_admin', 'org_admin', 'faculty']} />}>
          <Route path="/admin" element={<AdminDashboard />} />
          <Route path="/admin/events" element={<ManageEvents />} />
          <Route path="/admin/events/create" element={<CreateEvent />} />
          <Route path="/admin/events/:id/edit" element={<CreateEvent />} />
          <Route path="/admin/events/:id/analytics" element={<EventAnalytics />} />
          <Route path="/admin/announcements" element={<Announcements />} />
        </Route>

        {/* User Management - Super Admin Only */}
        <Route element={<ProtectedRoute allowedRoles={['super_admin']} />}>
          <Route path="/admin/users" element={<ManageUsers />} />
        </Route>

        {/* Organization Management - Super Admin Only */}
        <Route element={<ProtectedRoute allowedRoles={['super_admin']} />}>
          <Route path="/admin/organizations" element={<ManageOrganizations />} />
        </Route>

        {/* Certificate Generation - Super Admin & Org Admin */}
        <Route element={<ProtectedRoute allowedRoles={['super_admin', 'org_admin']} />}>
          <Route path="/admin/certificates" element={<Certificates />} />
        </Route>
      </Route>

      {/* Fallback - Redirect to home */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default App;
