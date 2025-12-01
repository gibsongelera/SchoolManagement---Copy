import { Routes, Route, Navigate, Suspense, lazy } from 'react-router-dom';
import { useAuth } from './context/AuthContext';

// Layouts - Load eagerly as they're always needed
import MainLayout from './layouts/MainLayout';
import AuthLayout from './layouts/AuthLayout';

// Components
import ProtectedRoute from './components/ProtectedRoute';
import LoadingScreen from './components/LoadingScreen';

// =====================================================
// Lazy-loaded pages for code splitting
// This significantly reduces initial bundle size
// =====================================================

// Auth Pages
const Login = lazy(() => import('./pages/auth/Login'));
const Register = lazy(() => import('./pages/auth/Register'));
const ForgotPassword = lazy(() => import('./pages/auth/ForgotPassword'));

// Public Pages - Home loads eagerly for better FCP
import Home from './pages/Home';
const Events = lazy(() => import('./pages/Events'));
const EventDetail = lazy(() => import('./pages/EventDetail'));
const Calendar = lazy(() => import('./pages/Calendar'));
const Leaderboard = lazy(() => import('./pages/Leaderboard'));

// Protected Pages
const Dashboard = lazy(() => import('./pages/Dashboard'));
const Profile = lazy(() => import('./pages/Profile'));
const MyEvents = lazy(() => import('./pages/MyEvents'));
const Certificates = lazy(() => import('./pages/Certificates'));
const Notifications = lazy(() => import('./pages/Notifications'));
const QRScanner = lazy(() => import('./pages/QRScanner'));
const EventChatPage = lazy(() => import('./pages/EventChatPage'));

// Admin Pages
const AdminDashboard = lazy(() => import('./pages/admin/AdminDashboard'));
const ManageEvents = lazy(() => import('./pages/admin/ManageEvents'));
const ManageUsers = lazy(() => import('./pages/admin/ManageUsers'));
const ManageOrganizations = lazy(() => import('./pages/admin/ManageOrganizations'));
const CreateEvent = lazy(() => import('./pages/admin/CreateEvent'));
const EventAnalytics = lazy(() => import('./pages/admin/EventAnalytics'));
const Announcements = lazy(() => import('./pages/admin/Announcements'));

// Page loading fallback component
const PageLoader = () => (
  <div className="page-loader">
    <div className="spinner"></div>
  </div>
);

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
    <Suspense fallback={<PageLoader />}>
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
    </Suspense>
  );
}

export default App;
