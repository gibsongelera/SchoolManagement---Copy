import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { useTheme } from '../context/ThemeContext';
import { 
  Calendar, Bell, User, LogOut, Settings, Menu, X, 
  Home, Trophy, QrCode, Sun, Moon, LayoutDashboard, 
  FileText, ChevronDown
} from 'lucide-react';

const Navbar = () => {
  const { 
    user, 
    isAuthenticated, 
    logout, 
    canManageEvents,
    canScanAttendance,
    canRegisterForEvents,
    isStudent,
    isSuperAdmin,
    isAdmin
  } = useAuth();
  const { unreadCount } = useSocket();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  // Public nav links - visible to everyone
  const navLinks = [
    { to: '/', label: 'Home', icon: Home },
    { to: '/events', label: 'Events', icon: Calendar },
    { to: '/calendar', label: 'Calendar', icon: Calendar },
    { to: '/leaderboard', label: 'Leaderboard', icon: Trophy },
  ];

  // User dropdown links - based on role
  const getUserLinks = () => {
    const links = [
      { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    ];
    
    // Students and Faculty can view their registered events
    if (canRegisterForEvents()) {
      links.push({ to: '/my-events', label: 'My Events', icon: Calendar });
    }
    
    // Everyone can view their certificates
    links.push({ to: '/certificates', label: 'Certificates', icon: FileText });
    
    return links;
  };

  const userLinks = isAuthenticated ? getUserLinks() : [];

  return (
    <nav className="navbar-custom">
      <div className="container">
        <div className="navbar-inner">
          {/* Logo */}
          <Link to="/" className="navbar-brand">
            <span className="brand-icon">📅</span>
            <span className="brand-text">CampusEvents</span>
          </Link>

          {/* Desktop Navigation */}
          <div className="navbar-nav">
            {navLinks.map(link => (
              <NavLink 
                key={link.to} 
                to={link.to} 
                className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
              >
                <link.icon size={18} />
                <span>{link.label}</span>
              </NavLink>
            ))}
          </div>

          {/* Right Side */}
          <div className="navbar-actions">
            {/* Theme Toggle */}
            <button className="btn-icon" onClick={toggleTheme} title="Toggle theme">
              {theme === 'dark' ? <Sun size={20} /> : <Moon size={20} />}
            </button>

            {isAuthenticated ? (
              <>
                {/* QR Scanner (for super_admin, org_admin, faculty only) */}
                {canScanAttendance() && (
                  <Link to="/scan" className="btn-icon qr-link-desktop" title="QR Scanner">
                    <QrCode size={20} />
                  </Link>
                )}

                {/* Notifications */}
                <Link to="/notifications" className="btn-icon notification-btn">
                  <Bell size={20} />
                  {unreadCount > 0 && (
                    <span className="notification-badge">{unreadCount > 9 ? '9+' : unreadCount}</span>
                  )}
                </Link>

                {/* User Dropdown */}
                <div className="user-dropdown">
                  <button 
                    className="user-dropdown-toggle"
                    onClick={() => setDropdownOpen(!dropdownOpen)}
                  >
                    <div className="user-avatar">
                      {user?.avatar ? (
                        <img src={user.avatar} alt={user.name} />
                      ) : (
                        <span>{user?.name?.charAt(0).toUpperCase()}</span>
                      )}
                    </div>
                    <span className="user-name">{user?.name?.split(' ')[0]}</span>
                    <ChevronDown size={16} className={`dropdown-arrow ${dropdownOpen ? 'open' : ''}`} />
                  </button>

                  {dropdownOpen && (
                    <>
                      <div className="dropdown-backdrop" onClick={() => setDropdownOpen(false)} />
                      <div className="dropdown-menu-custom">
                        <div className="dropdown-header">
                          <strong>{user?.name}</strong>
                          <small>{user?.email}</small>
                          <span className="badge badge-primary">{user?.role?.replace('_', ' ')}</span>
                        </div>
                        <div className="dropdown-divider" />
                        
                        {userLinks.map(link => (
                          <Link 
                            key={link.to} 
                            to={link.to} 
                            className="dropdown-item"
                            onClick={() => setDropdownOpen(false)}
                          >
                            <link.icon size={18} />
                            <span>{link.label}</span>
                          </Link>
                        ))}

                        {canManageEvents() && (
                          <>
                            <div className="dropdown-divider" />
                            <Link 
                              to="/admin" 
                              className="dropdown-item"
                              onClick={() => setDropdownOpen(false)}
                            >
                              <Settings size={18} />
                              <span>Admin Panel</span>
                            </Link>
                          </>
                        )}

                        <div className="dropdown-divider" />
                        <Link 
                          to="/profile" 
                          className="dropdown-item"
                          onClick={() => setDropdownOpen(false)}
                        >
                          <User size={18} />
                          <span>Profile</span>
                        </Link>
                        <button 
                          className="dropdown-item text-danger"
                          onClick={() => { setDropdownOpen(false); handleLogout(); }}
                        >
                          <LogOut size={18} />
                          <span>Logout</span>
                        </button>
                      </div>
                    </>
                  )}
                </div>
              </>
            ) : (
              <div className="auth-buttons">
                <Link to="/login" className="btn btn-ghost">Login</Link>
                <Link to="/register" className="btn btn-primary">Sign Up</Link>
              </div>
            )}

            {/* Mobile Menu Toggle */}
            <button 
              className="btn-icon mobile-menu-toggle"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              aria-label="Toggle menu"
            >
              {mobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
            </button>
          </div>
        </div>

        {/* Mobile Menu */}
        {mobileMenuOpen && (
          <div className="mobile-menu">
            {navLinks.map(link => (
              <NavLink 
                key={link.to} 
                to={link.to} 
                className={({ isActive }) => `mobile-nav-link ${isActive ? 'active' : ''}`}
                onClick={() => setMobileMenuOpen(false)}
              >
                <link.icon size={20} />
                <span>{link.label}</span>
              </NavLink>
            ))}
            
            {isAuthenticated ? (
              <>
                <div className="mobile-divider" />
                {userLinks.map(link => (
                  <NavLink 
                    key={link.to} 
                    to={link.to} 
                    className={({ isActive }) => `mobile-nav-link ${isActive ? 'active' : ''}`}
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    <link.icon size={20} />
                    <span>{link.label}</span>
                  </NavLink>
                ))}
                {canManageEvents() && (
                  <NavLink 
                    to="/admin" 
                    className={({ isActive }) => `mobile-nav-link ${isActive ? 'active' : ''}`}
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    <Settings size={20} />
                    <span>Admin Panel</span>
                  </NavLink>
                )}
              </>
            ) : (
              <>
                <div className="mobile-divider" />
                <div className="mobile-auth-buttons">
                  <Link to="/login" className="btn btn-outline-primary w-100" onClick={() => setMobileMenuOpen(false)}>
                    Login
                  </Link>
                  <Link to="/register" className="btn btn-primary w-100" onClick={() => setMobileMenuOpen(false)}>
                    Sign Up
                  </Link>
                </div>
              </>
            )}
          </div>
        )}
      </div>

      <style>{`
        .navbar-custom {
          background: var(--bg-secondary);
          border-bottom: 1px solid var(--border-color);
          position: sticky;
          top: 0;
          z-index: 1000;
          backdrop-filter: blur(12px);
        }
        
        .navbar-inner {
          display: flex;
          flex-direction: row;
          align-items: center;
          justify-content: space-between;
          height: 70px;
          gap: 24px;
          flex-wrap: nowrap;
        }
        
        .navbar-brand {
          display: flex;
          align-items: center;
          gap: 10px;
          font-weight: 700;
          font-size: 1.25rem;
          color: var(--text-primary);
          text-decoration: none;
          flex-shrink: 0;
        }
        
        .brand-icon {
          font-size: 1.5rem;
        }
        
        .brand-text {
          background: var(--accent-gradient);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          background-clip: text;
        }
        
        .navbar-nav {
          display: none;
        }
        
        @media (min-width: 992px) {
          .navbar-nav {
            display: flex;
            flex-direction: row;
            align-items: center;
            gap: 8px;
            flex: 1;
            justify-content: center;
          }
          
          .navbar-nav .nav-link {
            display: inline-flex;
            flex-direction: row;
          }
        }
        
        .nav-link {
          display: flex;
          flex-direction: row;
          align-items: center;
          gap: 8px;
          padding: 10px 16px;
          color: var(--text-secondary);
          border-radius: var(--radius-md);
          transition: all var(--transition-fast);
          text-decoration: none;
          font-weight: 500;
          white-space: nowrap;
          flex-shrink: 0;
        }
        
        .nav-link:hover {
          color: var(--text-primary);
          background: var(--card-hover);
        }
        
        .nav-link.active {
          color: var(--accent-primary);
          background: rgba(0, 217, 255, 0.1);
        }
        
        .navbar-actions {
          display: flex;
          align-items: center;
          gap: 8px;
          flex-shrink: 0;
        }
        
        .btn-icon {
          display: flex;
          align-items: center;
          justify-content: center;
          width: 40px;
          height: 40px;
          border: none;
          background: transparent;
          color: var(--text-secondary);
          border-radius: var(--radius-md);
          cursor: pointer;
          transition: all var(--transition-fast);
          flex-shrink: 0;
        }
        
        .btn-icon:hover {
          background: var(--card-hover);
          color: var(--text-primary);
        }
        
        .notification-btn {
          position: relative;
        }
        
        .notification-badge {
          position: absolute;
          top: 4px;
          right: 4px;
          min-width: 18px;
          height: 18px;
          padding: 0 5px;
          background: var(--danger);
          color: white;
          font-size: 0.7rem;
          font-weight: 600;
          border-radius: 10px;
          display: flex;
          align-items: center;
          justify-content: center;
        }
        
        .user-dropdown {
          position: relative;
        }
        
        .user-dropdown-toggle {
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 6px 12px;
          background: var(--bg-tertiary);
          border: 1px solid var(--border-color);
          border-radius: var(--radius-lg);
          cursor: pointer;
          transition: all var(--transition-fast);
        }
        
        .user-dropdown-toggle:hover {
          border-color: var(--border-light);
        }
        
        .user-avatar {
          width: 32px;
          height: 32px;
          border-radius: 50%;
          background: var(--accent-gradient);
          display: flex;
          align-items: center;
          justify-content: center;
          color: white;
          font-weight: 600;
          font-size: 0.875rem;
          overflow: hidden;
          flex-shrink: 0;
        }
        
        .user-avatar img {
          width: 100%;
          height: 100%;
          object-fit: cover;
        }
        
        .user-name {
          color: var(--text-primary);
          font-weight: 500;
          display: none;
        }
        
        @media (min-width: 768px) {
          .user-name {
            display: block;
          }
        }
        
        .dropdown-arrow {
          color: var(--text-muted);
          transition: transform var(--transition-fast);
        }
        
        .dropdown-arrow.open {
          transform: rotate(180deg);
        }
        
        .dropdown-backdrop {
          position: fixed;
          inset: 0;
          z-index: 999;
        }
        
        .dropdown-menu-custom {
          position: absolute;
          top: calc(100% + 8px);
          right: 0;
          min-width: 240px;
          background: var(--card-bg);
          border: 1px solid var(--border-color);
          border-radius: var(--radius-lg);
          box-shadow: var(--shadow-lg);
          z-index: 1000;
          animation: slideUp 0.2s ease;
        }
        
        .dropdown-header {
          padding: 16px;
          display: flex;
          flex-direction: column;
          gap: 4px;
        }
        
        .dropdown-header strong {
          color: var(--text-primary);
        }
        
        .dropdown-header small {
          color: var(--text-muted);
          font-size: 0.8rem;
        }
        
        .dropdown-divider {
          height: 1px;
          background: var(--border-color);
          margin: 8px 0;
        }
        
        .dropdown-item {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 12px 16px;
          color: var(--text-primary);
          text-decoration: none;
          transition: all var(--transition-fast);
          border: none;
          background: none;
          width: 100%;
          cursor: pointer;
          font-size: 0.9rem;
        }
        
        .dropdown-item:hover {
          background: var(--card-hover);
        }
        
        .dropdown-item.text-danger {
          color: var(--danger);
        }
        
        .auth-buttons {
          display: none;
          gap: 8px;
        }
        
        @media (min-width: 768px) {
          .auth-buttons {
            display: flex;
          }
        }
        
        /* Mobile Menu Toggle Button */
        .mobile-menu-toggle {
          display: flex;
        }
        
        @media (min-width: 992px) {
          .mobile-menu-toggle {
            display: none;
          }
        }
        
        /* Mobile Menu */
        .mobile-menu {
          display: block;
          padding: 16px 0;
          border-top: 1px solid var(--border-color);
          animation: slideDown 0.25s ease;
          background: var(--bg-secondary);
        }
        
        @media (min-width: 992px) {
          .mobile-menu {
            display: none;
          }
        }
        
        .mobile-nav-link {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 14px 16px;
          color: var(--text-secondary);
          text-decoration: none;
          border-radius: var(--radius-md);
          margin: 4px 0;
          transition: all var(--transition-fast);
          font-size: 1rem;
        }
        
        .mobile-nav-link:hover,
        .mobile-nav-link.active {
          color: var(--text-primary);
          background: var(--card-hover);
        }
        
        .mobile-nav-link.active {
          color: var(--accent-primary);
          background: rgba(0, 217, 255, 0.1);
        }
        
        .mobile-divider {
          height: 1px;
          background: var(--border-color);
          margin: 12px 0;
        }
        
        .mobile-auth-buttons {
          display: flex;
          flex-direction: column;
          gap: 8px;
          padding: 8px 0;
        }
        
        @keyframes slideUp {
          from {
            opacity: 0;
            transform: translateY(10px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        
        @keyframes slideDown {
          from {
            opacity: 0;
            transform: translateY(-10px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        
        /* Hide QR scanner link on mobile */
        .qr-link-desktop {
          display: none;
        }
        
        @media (min-width: 768px) {
          .qr-link-desktop {
            display: flex;
          }
        }
      `}</style>
    </nav>
  );
};

export default Navbar;

