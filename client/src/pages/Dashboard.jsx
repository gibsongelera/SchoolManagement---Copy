import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { usersAPI, eventsAPI, notificationsAPI } from '../services/api';
import { 
  Calendar, Users, Trophy, Award, Star, ArrowRight, 
  Bell, Clock, MapPin, CheckCircle, TrendingUp,
  AlertCircle, FileText, QrCode, Settings
} from 'lucide-react';
import { format } from 'date-fns';

const Dashboard = () => {
  const { 
    user, 
    isStudent, 
    isFaculty, 
    isAdmin, 
    isSuperAdmin,
    canManageEvents,
    canApproveEvents,
    canScanAttendance
  } = useAuth();
  const [stats, setStats] = useState(null);
  const [upcomingEvents, setUpcomingEvents] = useState([]);
  const [recentBadges, setRecentBadges] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;
    
    const loadDashboardData = async () => {
      try {
        const [userRes, eventsRes, badgesRes, notifRes] = await Promise.all([
          usersAPI.getOne(user.id),
          eventsAPI.getAll({ upcoming: true, limit: 5 }),
          usersAPI.getBadges(user.id),
          notificationsAPI.getAll({ limit: 5 })
        ]);

        if (isMounted) {
          setStats(userRes.data.data?.stats);
          setUpcomingEvents(eventsRes.data.data || []);
          setRecentBadges(badgesRes.data.data?.slice(0, 4) || []);
          setNotifications(notifRes.data.data || []);
        }
      } catch (error) {
        if (isMounted) {
          console.error('Error loading dashboard:', error);
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };
    
    loadDashboardData();
    
    return () => {
      isMounted = false;
    };
  }, [user]);

  if (loading) {
    return (
      <div className="dashboard-loading">
        <div className="spinner"></div>
      </div>
    );
  }

  const statCards = [
    { icon: Calendar, label: 'Events Registered', value: stats?.events_registered || 0, color: '#00d9ff' },
    { icon: CheckCircle, label: 'Events Attended', value: stats?.events_attended || 0, color: '#10b981' },
    { icon: Trophy, label: 'Total Points', value: user?.points || 0, color: '#f59e0b' },
    { icon: Award, label: 'Badges Earned', value: stats?.badges_earned || 0, color: '#7c3aed' }
  ];

  return (
    <div className="dashboard-page">
      <div className="container py-4">
        {/* Welcome Header */}
        <div className="welcome-section">
          <div className="welcome-content">
            <h1>Welcome back, {user?.name?.split(' ')[0]}! 👋</h1>
            <p>
              {isStudent() && "Here's what's happening with your campus activities"}
              {isFaculty() && "Manage your events and track student engagement"}
              {isAdmin() && "Oversee campus events and manage the system"}
            </p>
            <span className="role-badge">{user?.role?.replace('_', ' ')}</span>
          </div>
          <div className="welcome-actions">
            <Link to="/events" className="btn btn-primary">
              Browse Events <ArrowRight size={18} />
            </Link>
            {canManageEvents() && (
              <Link to="/admin/events/create" className="btn btn-outline-primary">
                Create Event
              </Link>
            )}
          </div>
        </div>

        {/* Quick Actions for Admins/Faculty */}
        {canManageEvents() && (
          <div className="quick-actions">
            <Link to="/admin" className="quick-action-card">
              <Settings size={24} />
              <span>Admin Panel</span>
            </Link>
            {canScanAttendance() && (
              <Link to="/scan" className="quick-action-card">
                <QrCode size={24} />
                <span>Scan QR</span>
              </Link>
            )}
            <Link to="/admin/events" className="quick-action-card">
              <Calendar size={24} />
              <span>Manage Events</span>
            </Link>
            {canApproveEvents() && (
              <Link to="/admin/events?status=pending" className="quick-action-card highlight">
                <AlertCircle size={24} />
                <span>Pending Approvals</span>
              </Link>
            )}
          </div>
        )}

        {/* Stats Grid */}
        <div className="stats-grid">
          {statCards.map((stat, index) => (
            <div 
              key={index} 
              className="stat-card"
              style={{ '--accent': stat.color }}
            >
              <div className="stat-icon">
                <stat.icon size={24} />
              </div>
              <div className="stat-content">
                <span className="stat-value">{stat.value}</span>
                <span className="stat-label">{stat.label}</span>
              </div>
            </div>
          ))}
        </div>

        <div className="dashboard-grid">
          {/* Upcoming Events */}
          <div className="dashboard-card">
            <div className="card-header">
              <h2>
                <Calendar size={20} />
                Upcoming Events
              </h2>
              <Link to="/events" className="view-all">View All</Link>
            </div>
            <div className="card-content">
              {upcomingEvents.length > 0 ? (
                <div className="events-list">
                  {upcomingEvents.map(event => (
                    <Link key={event.id} to={`/events/${event.id}`} className="event-item">
                      <div className="event-date">
                        <span className="month">{format(new Date(event.start_date), 'MMM')}</span>
                        <span className="day">{format(new Date(event.start_date), 'd')}</span>
                      </div>
                      <div className="event-info">
                        <h4>{event.title}</h4>
                        <div className="event-meta">
                          <span><Clock size={14} /> {format(new Date(event.start_date), 'h:mm a')}</span>
                          <span><MapPin size={14} /> {event.location}</span>
                        </div>
                      </div>
                      {event.user_registration_status && (
                        <span className="registered-badge">Registered</span>
                      )}
                    </Link>
                  ))}
                </div>
              ) : (
                <div className="empty-state">
                  <Calendar size={40} />
                  <p>No upcoming events</p>
                  <Link to="/events" className="btn btn-outline-primary btn-sm">
                    Browse Events
                  </Link>
                </div>
              )}
            </div>
          </div>

          {/* Notifications */}
          <div className="dashboard-card">
            <div className="card-header">
              <h2>
                <Bell size={20} />
                Recent Notifications
              </h2>
              <Link to="/notifications" className="view-all">View All</Link>
            </div>
            <div className="card-content">
              {notifications.length > 0 ? (
                <div className="notifications-list">
                  {notifications.map(notif => (
                    <div key={notif.id} className={`notification-item ${notif.is_read ? '' : 'unread'}`}>
                      <div className={`notif-icon ${notif.type}`}>
                        {notif.type === 'badge' ? <Award size={16} /> :
                         notif.type === 'event' ? <Calendar size={16} /> :
                         <Bell size={16} />}
                      </div>
                      <div className="notif-content">
                        <p>{notif.title}</p>
                        <span>{format(new Date(notif.created_at), 'MMM d, h:mm a')}</span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="empty-state">
                  <Bell size={40} />
                  <p>No notifications</p>
                </div>
              )}
            </div>
          </div>

          {/* Badges */}
          <div className="dashboard-card">
            <div className="card-header">
              <h2>
                <Award size={20} />
                Your Badges
              </h2>
              <Link to="/profile" className="view-all">View All</Link>
            </div>
            <div className="card-content">
              {recentBadges.length > 0 ? (
                <div className="badges-grid">
                  {recentBadges.map(badge => (
                    <div key={badge.id} className="badge-item">
                      <div className="badge-icon" style={{ background: badge.color }}>
                        {badge.icon === 'star' ? <Star size={24} /> :
                         badge.icon === 'trophy' ? <Trophy size={24} /> :
                         <Award size={24} />}
                      </div>
                      <span className="badge-name">{badge.name}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="empty-state">
                  <Award size={40} />
                  <p>No badges yet</p>
                  <span>Attend events to earn badges!</span>
                </div>
              )}
            </div>
          </div>

          {/* Leaderboard Preview */}
          <div className="dashboard-card">
            <div className="card-header">
              <h2>
                <TrendingUp size={20} />
                Your Ranking
              </h2>
              <Link to="/leaderboard" className="view-all">Full Leaderboard</Link>
            </div>
            <div className="card-content">
              <div className="ranking-display">
                <div className="rank-badge">
                  <span className="rank-number">#{stats?.leaderboard_rank || '-'}</span>
                  <span className="rank-label">Your Rank</span>
                </div>
                <div className="rank-stats">
                  <div className="rank-stat">
                    <Trophy size={20} />
                    <span>{user?.points || 0} points</span>
                  </div>
                  <div className="rank-stat">
                    <CheckCircle size={20} />
                    <span>{stats?.events_attended || 0} events</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <style>{`
        .dashboard-page {
          min-height: calc(100vh - 70px);
          background: var(--bg-primary);
        }
        
        .dashboard-loading {
          display: flex;
          justify-content: center;
          padding: 100px 0;
        }
        
        .welcome-section {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 32px;
          padding: 32px;
          background: var(--card-bg);
          border: 1px solid var(--border-color);
          border-radius: var(--radius-xl);
        }
        
        .welcome-content h1 {
          font-size: 1.75rem;
          margin-bottom: 8px;
        }
        
        .welcome-content p {
          color: var(--text-secondary);
        }
        
        .stats-grid {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: 20px;
          margin-bottom: 32px;
        }
        
        .stat-card {
          display: flex;
          align-items: center;
          gap: 20px;
          padding: 24px;
          background: var(--card-bg);
          border: 1px solid var(--border-color);
          border-radius: var(--radius-lg);
          transition: all var(--transition-normal);
        }
        
        .stat-card:hover {
          border-color: var(--accent);
          box-shadow: 0 0 20px rgba(var(--accent), 0.1);
        }
        
        .stat-icon {
          width: 56px;
          height: 56px;
          background: linear-gradient(135deg, var(--accent), color-mix(in srgb, var(--accent) 70%, black));
          border-radius: var(--radius-md);
          display: flex;
          align-items: center;
          justify-content: center;
          color: white;
        }
        
        .stat-content {
          display: flex;
          flex-direction: column;
        }
        
        .stat-value {
          font-size: 1.75rem;
          font-weight: 700;
          color: var(--text-primary);
        }
        
        .stat-label {
          color: var(--text-muted);
          font-size: 0.85rem;
        }
        
        .dashboard-grid {
          display: grid;
          grid-template-columns: repeat(2, 1fr);
          gap: 24px;
        }
        
        .dashboard-card {
          background: var(--card-bg);
          border: 1px solid var(--border-color);
          border-radius: var(--radius-lg);
          overflow: hidden;
        }
        
        .card-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 20px 24px;
          border-bottom: 1px solid var(--border-color);
        }
        
        .card-header h2 {
          display: flex;
          align-items: center;
          gap: 10px;
          font-size: 1.1rem;
          margin: 0;
        }
        
        .view-all {
          color: var(--accent-primary);
          font-size: 0.9rem;
          font-weight: 500;
        }
        
        .card-content {
          padding: 20px 24px;
        }
        
        .events-list {
          display: flex;
          flex-direction: column;
          gap: 12px;
        }
        
        .event-item {
          display: flex;
          align-items: center;
          gap: 16px;
          padding: 16px;
          background: var(--bg-tertiary);
          border-radius: var(--radius-md);
          text-decoration: none;
          transition: all var(--transition-fast);
        }
        
        .event-item:hover {
          background: var(--card-hover);
        }
        
        .event-date {
          display: flex;
          flex-direction: column;
          align-items: center;
          padding: 8px 12px;
          background: var(--accent-gradient);
          border-radius: var(--radius-sm);
          color: white;
        }
        
        .event-date .month {
          font-size: 0.7rem;
          text-transform: uppercase;
          font-weight: 500;
        }
        
        .event-date .day {
          font-size: 1.25rem;
          font-weight: 700;
        }
        
        .event-info {
          flex: 1;
        }
        
        .event-info h4 {
          color: var(--text-primary);
          margin-bottom: 4px;
          font-size: 0.95rem;
        }
        
        .event-meta {
          display: flex;
          gap: 16px;
          color: var(--text-muted);
          font-size: 0.8rem;
        }
        
        .event-meta span {
          display: flex;
          align-items: center;
          gap: 4px;
        }
        
        .registered-badge {
          padding: 4px 10px;
          background: rgba(16, 185, 129, 0.15);
          color: var(--success);
          border-radius: 20px;
          font-size: 0.75rem;
          font-weight: 500;
        }
        
        .notifications-list {
          display: flex;
          flex-direction: column;
          gap: 12px;
        }
        
        .notification-item {
          display: flex;
          gap: 12px;
          padding: 12px;
          border-radius: var(--radius-md);
          transition: background var(--transition-fast);
        }
        
        .notification-item.unread {
          background: var(--bg-tertiary);
        }
        
        .notif-icon {
          width: 36px;
          height: 36px;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          background: var(--bg-tertiary);
          color: var(--text-secondary);
        }
        
        .notif-icon.badge { background: rgba(124, 58, 237, 0.2); color: #7c3aed; }
        .notif-icon.event { background: rgba(0, 217, 255, 0.2); color: var(--accent-primary); }
        
        .notif-content {
          flex: 1;
        }
        
        .notif-content p {
          color: var(--text-primary);
          font-size: 0.9rem;
          margin-bottom: 2px;
        }
        
        .notif-content span {
          color: var(--text-muted);
          font-size: 0.8rem;
        }
        
        .badges-grid {
          display: grid;
          grid-template-columns: repeat(2, 1fr);
          gap: 16px;
        }
        
        .badge-item {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 8px;
          padding: 16px;
          background: var(--bg-tertiary);
          border-radius: var(--radius-md);
        }
        
        .badge-icon {
          width: 48px;
          height: 48px;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          color: white;
        }
        
        .badge-name {
          font-size: 0.85rem;
          color: var(--text-primary);
          text-align: center;
        }
        
        .ranking-display {
          text-align: center;
        }
        
        .rank-badge {
          display: inline-flex;
          flex-direction: column;
          padding: 24px 40px;
          background: var(--accent-gradient);
          border-radius: var(--radius-lg);
          margin-bottom: 20px;
        }
        
        .rank-number {
          font-size: 2.5rem;
          font-weight: 800;
          color: white;
        }
        
        .rank-label {
          color: rgba(255, 255, 255, 0.8);
          font-size: 0.85rem;
        }
        
        .rank-stats {
          display: flex;
          justify-content: center;
          gap: 32px;
        }
        
        .rank-stat {
          display: flex;
          align-items: center;
          gap: 8px;
          color: var(--text-secondary);
        }
        
        .empty-state {
          text-align: center;
          padding: 32px 16px;
          color: var(--text-muted);
        }
        
        .empty-state svg {
          margin-bottom: 12px;
          opacity: 0.5;
        }
        
        .empty-state p {
          margin-bottom: 8px;
        }
        
        @media (max-width: 1200px) {
          .stats-grid {
            grid-template-columns: repeat(2, 1fr);
          }
        }
        
        @media (max-width: 992px) {
          .dashboard-grid {
            grid-template-columns: 1fr;
          }
        }
        
        .role-badge {
          display: inline-block;
          padding: 4px 12px;
          background: var(--accent-gradient);
          color: white;
          border-radius: 20px;
          font-size: 0.75rem;
          font-weight: 600;
          text-transform: capitalize;
          margin-top: 8px;
        }
        
        .welcome-actions {
          display: flex;
          gap: 12px;
          flex-wrap: wrap;
        }
        
        .quick-actions {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(140px, 1fr));
          gap: 16px;
          margin-bottom: 32px;
        }
        
        .quick-action-card {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 12px;
          padding: 24px 16px;
          background: var(--card-bg);
          border: 1px solid var(--border-color);
          border-radius: var(--radius-lg);
          color: var(--text-primary);
          text-decoration: none;
          transition: all var(--transition-fast);
        }
        
        .quick-action-card:hover {
          background: var(--card-hover);
          border-color: var(--accent-primary);
          transform: translateY(-2px);
        }
        
        .quick-action-card svg {
          color: var(--accent-primary);
        }
        
        .quick-action-card span {
          font-size: 0.9rem;
          font-weight: 500;
          text-align: center;
        }
        
        .quick-action-card.highlight {
          border-color: var(--warning);
          background: rgba(245, 158, 11, 0.1);
        }
        
        .quick-action-card.highlight svg {
          color: var(--warning);
        }
        
        @media (max-width: 768px) {
          .welcome-section {
            flex-direction: column;
            text-align: center;
            gap: 20px;
          }
          
          .welcome-actions {
            justify-content: center;
          }
          
          .stats-grid {
            grid-template-columns: 1fr;
          }
          
          .stat-card {
            padding: 20px;
          }
          
          .quick-actions {
            grid-template-columns: repeat(2, 1fr);
          }
        }
      `}</style>
    </div>
  );
};

export default Dashboard;

