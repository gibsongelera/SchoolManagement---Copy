import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { eventsAPI, leaderboardAPI, analyticsAPI } from '../services/api';
import { Calendar, Users, Trophy, QrCode, Award, ArrowRight, MapPin, Clock } from 'lucide-react';
import { format } from 'date-fns';

const Home = () => {
  const [upcomingEvents, setUpcomingEvents] = useState([]);
  const [topUsers, setTopUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statsLoading, setStatsLoading] = useState(true);
  const [stats, setStats] = useState({
    totalEvents: 0,
    totalUsers: 0,
    totalAttendance: 0
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      // Load events and leaderboard in parallel
      const [eventsRes, leaderboardRes] = await Promise.all([
        eventsAPI.getAll({ upcoming: true, limit: 6 }),
        leaderboardAPI.get('all', { limit: 5 })
      ]);

      setUpcomingEvents(eventsRes.data.data || []);
      setTopUsers(leaderboardRes.data.data?.leaderboard || []);
      
      // Try to get real analytics stats
      try {
        const analyticsRes = await analyticsAPI.overview();
        if (analyticsRes.data?.data) {
          const { total_events, total_users, total_attendance } = analyticsRes.data.data;
          setStats({
            totalEvents: total_events || eventsRes.data.pagination?.total || 0,
            totalUsers: total_users || 0,
            totalAttendance: total_attendance || 0
          });
        }
      } catch (analyticsError) {
        // Fallback to events count from pagination if analytics fails
        setStats({
          totalEvents: eventsRes.data.pagination?.total || 0,
          totalUsers: 0,
          totalAttendance: 0
        });
      }
      setStatsLoading(false);
    } catch (error) {
      console.error('Error loading home data:', error);
      setStatsLoading(false);
    } finally {
      setLoading(false);
    }
  };

  const features = [
    {
      icon: Calendar,
      title: 'Event Management',
      description: 'Create and manage campus events with ease. Track registrations and attendance.'
    },
    {
      icon: QrCode,
      title: 'QR Attendance',
      description: 'Quick check-in with QR codes. Verify attendance in seconds.'
    },
    {
      icon: Trophy,
      title: 'Gamification',
      description: 'Earn points and badges for participation. Compete on the leaderboard.'
    },
    {
      icon: Award,
      title: 'Certificates',
      description: 'Automatically generate certificates for event attendees.'
    }
  ];

  return (
    <div className="home-page">
      {/* Hero Section */}
      <section className="hero-section">
        <div className="hero-background">
          <div className="hero-gradient-1"></div>
          <div className="hero-gradient-2"></div>
          <div className="hero-grid"></div>
        </div>
        <div className="container">
          <div className="hero-content">
            <span className="hero-badge animate-fade-in">
              🎉 Campus Event Management System
            </span>
            <h1 className="hero-title animate-slide-up">
              Discover & Join<br />
              <span className="text-gradient">Amazing Events</span>
            </h1>
            <p className="hero-description animate-slide-up stagger-1">
              Your central platform for campus events. Create, manage, and participate
              in school activities. Earn points, badges, and certificates!
            </p>
            <div className="hero-actions animate-slide-up stagger-2">
              <Link to="/events" className="btn btn-primary btn-lg">
                Browse Events <ArrowRight size={20} />
              </Link>
              <Link to="/register" className="btn btn-outline-primary btn-lg">
                Join Now
              </Link>
            </div>
            <div className="hero-stats animate-slide-up stagger-3">
              <div className="stat-item">
                <span className="stat-value">
                  {statsLoading ? '...' : (stats.totalEvents > 0 ? `${stats.totalEvents}+` : '—')}
                </span>
                <span className="stat-label">Events</span>
              </div>
              <div className="stat-item">
                <span className="stat-value">
                  {statsLoading ? '...' : (stats.totalUsers > 0 ? `${stats.totalUsers}+` : '—')}
                </span>
                <span className="stat-label">Users</span>
              </div>
              <div className="stat-item">
                <span className="stat-value">
                  {statsLoading ? '...' : (stats.totalAttendance > 0 ? `${stats.totalAttendance}+` : '—')}
                </span>
                <span className="stat-label">Attendees</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="features-section">
        <div className="container">
          <div className="section-header">
            <h2>Why Choose Us?</h2>
            <p>Everything you need to manage campus events efficiently</p>
          </div>
          <div className="features-grid">
            {features.map((feature, index) => (
              <div key={index} className="feature-card animate-slide-up" style={{ animationDelay: `${index * 0.1}s` }}>
                <div className="feature-icon">
                  <feature.icon size={28} />
                </div>
                <h3>{feature.title}</h3>
                <p>{feature.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Upcoming Events Section */}
      <section className="events-section">
        <div className="container">
          <div className="section-header">
            <h2>Upcoming Events</h2>
            <Link to="/events" className="view-all-link">
              View All <ArrowRight size={18} />
            </Link>
          </div>
          
          {loading ? (
            <div className="text-center py-5">
              <div className="spinner"></div>
            </div>
          ) : upcomingEvents.length > 0 ? (
            <div className="events-grid">
              {upcomingEvents.map((event, index) => (
                <Link 
                  key={event.id} 
                  to={`/events/${event.id}`} 
                  className="event-card animate-slide-up"
                  style={{ animationDelay: `${index * 0.1}s` }}
                >
                  <div className="event-image">
                    {event.image ? (
                      <img src={event.image} alt={event.title} />
                    ) : (
                      <div className="event-placeholder">
                        <Calendar size={48} />
                      </div>
                    )}
                    {event.category_name && (
                      <span className="event-category" style={{ background: event.category_color }}>
                        {event.category_name}
                      </span>
                    )}
                  </div>
                  <div className="event-content">
                    <h3>{event.title}</h3>
                    <div className="event-meta">
                      <span>
                        <Clock size={14} />
                        {format(new Date(event.start_date), 'MMM d, yyyy')}
                      </span>
                      <span>
                        <MapPin size={14} />
                        {event.location}
                      </span>
                    </div>
                    <div className="event-footer">
                      <span className="event-registrations">
                        <Users size={14} />
                        {event.registration_count || 0} registered
                      </span>
                      <span className="event-points">+{event.points_reward} pts</span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <div className="empty-state">
              <Calendar size={48} />
              <h3>No upcoming events</h3>
              <p>Check back later for new events!</p>
            </div>
          )}
        </div>
      </section>

      {/* Leaderboard Preview */}
      <section className="leaderboard-section">
        <div className="container">
          <div className="leaderboard-card">
            <div className="leaderboard-header">
              <div>
                <h2>🏆 Top Participants</h2>
                <p>This month's most active members</p>
              </div>
              <Link to="/leaderboard" className="btn btn-outline-primary">
                View Full Leaderboard
              </Link>
            </div>
            <div className="leaderboard-list">
              {topUsers.slice(0, 5).map((user, index) => (
                <div key={user.id} className="leaderboard-item">
                  <span className={`rank rank-${index + 1}`}>{index + 1}</span>
                  <div className="user-avatar">
                    {user.avatar ? (
                      <img src={user.avatar} alt={user.name} />
                    ) : (
                      <span>{user.name?.charAt(0)}</span>
                    )}
                  </div>
                  <div className="user-info">
                    <span className="user-name">{user.name}</span>
                    <span className="user-stats">{user.events_attended} events</span>
                  </div>
                  <span className="user-points">{user.points} pts</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="cta-section">
        <div className="container">
          <div className="cta-card">
            <h2>Ready to Get Started?</h2>
            <p>Join thousands of students already using CampusEvents</p>
            <div className="cta-actions">
              <Link to="/register" className="btn btn-primary btn-lg">
                Create Free Account
              </Link>
              <Link to="/events" className="btn btn-ghost btn-lg">
                Browse Events
              </Link>
            </div>
          </div>
        </div>
      </section>

      <style>{`
        .home-page {
          overflow-x: hidden;
        }
        
        /* Hero Section */
        .hero-section {
          position: relative;
          padding: 100px 0 80px;
          min-height: 90vh;
          display: flex;
          align-items: center;
        }
        
        .hero-background {
          position: absolute;
          inset: 0;
          overflow: hidden;
        }
        
        .hero-gradient-1 {
          position: absolute;
          width: 800px;
          height: 800px;
          background: radial-gradient(circle, rgba(0, 217, 255, 0.12) 0%, transparent 70%);
          top: -200px;
          right: -200px;
          animation: float 20s ease-in-out infinite;
        }
        
        .hero-gradient-2 {
          position: absolute;
          width: 600px;
          height: 600px;
          background: radial-gradient(circle, rgba(124, 58, 237, 0.1) 0%, transparent 70%);
          bottom: -100px;
          left: -100px;
          animation: float 15s ease-in-out infinite reverse;
        }
        
        .hero-grid {
          position: absolute;
          inset: 0;
          background-image: 
            linear-gradient(rgba(255, 255, 255, 0.02) 1px, transparent 1px),
            linear-gradient(90deg, rgba(255, 255, 255, 0.02) 1px, transparent 1px);
          background-size: 60px 60px;
        }
        
        .hero-content {
          position: relative;
          z-index: 1;
          max-width: 800px;
        }
        
        .hero-badge {
          display: inline-block;
          padding: 8px 16px;
          background: var(--bg-tertiary);
          border: 1px solid var(--border-color);
          border-radius: 50px;
          font-size: 0.9rem;
          margin-bottom: 24px;
        }
        
        .hero-title {
          font-size: 4rem;
          font-weight: 800;
          line-height: 1.1;
          margin-bottom: 24px;
        }
        
        .hero-description {
          font-size: 1.25rem;
          color: var(--text-secondary);
          line-height: 1.7;
          margin-bottom: 32px;
          max-width: 600px;
        }
        
        .hero-actions {
          display: flex;
          gap: 16px;
          margin-bottom: 60px;
        }
        
        .btn-lg {
          padding: 14px 28px;
          font-size: 1.1rem;
        }
        
        .hero-stats {
          display: flex;
          gap: 48px;
        }
        
        .stat-item {
          display: flex;
          flex-direction: column;
        }
        
        .stat-value {
          font-size: 2rem;
          font-weight: 700;
          color: var(--accent-primary);
        }
        
        .stat-label {
          color: var(--text-muted);
        }
        
        /* Features Section */
        .features-section {
          padding: 100px 0;
          background: var(--bg-secondary);
        }
        
        .section-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 48px;
        }
        
        .section-header h2 {
          font-size: 2rem;
          font-weight: 700;
        }
        
        .section-header p {
          color: var(--text-secondary);
          margin-top: 8px;
        }
        
        .view-all-link {
          display: flex;
          align-items: center;
          gap: 8px;
          color: var(--accent-primary);
          font-weight: 500;
        }
        
        .features-grid {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: 24px;
        }
        
        .feature-card {
          background: var(--card-bg);
          border: 1px solid var(--border-color);
          border-radius: var(--radius-lg);
          padding: 32px;
          transition: all var(--transition-normal);
        }
        
        .feature-card:hover {
          border-color: var(--accent-primary);
          transform: translateY(-4px);
          box-shadow: var(--shadow-glow);
        }
        
        .feature-icon {
          width: 56px;
          height: 56px;
          background: var(--accent-gradient);
          border-radius: var(--radius-md);
          display: flex;
          align-items: center;
          justify-content: center;
          color: white;
          margin-bottom: 20px;
        }
        
        .feature-card h3 {
          font-size: 1.25rem;
          margin-bottom: 12px;
        }
        
        .feature-card p {
          color: var(--text-secondary);
          font-size: 0.9rem;
          line-height: 1.6;
        }
        
        /* Events Section */
        .events-section {
          padding: 100px 0;
        }
        
        .events-grid {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 24px;
        }
        
        .event-card {
          background: var(--card-bg);
          border: 1px solid var(--border-color);
          border-radius: var(--radius-lg);
          overflow: hidden;
          text-decoration: none;
          transition: all var(--transition-normal);
        }
        
        .event-card:hover {
          border-color: var(--border-light);
          transform: translateY(-4px);
          box-shadow: var(--shadow-md);
        }
        
        .event-image {
          position: relative;
          height: 180px;
          background: var(--bg-tertiary);
        }
        
        .event-image img {
          width: 100%;
          height: 100%;
          object-fit: cover;
        }
        
        .event-placeholder {
          display: flex;
          align-items: center;
          justify-content: center;
          height: 100%;
          color: var(--text-muted);
        }
        
        .event-category {
          position: absolute;
          top: 12px;
          left: 12px;
          padding: 4px 12px;
          border-radius: 20px;
          font-size: 0.75rem;
          font-weight: 500;
          color: white;
        }
        
        .event-content {
          padding: 20px;
        }
        
        .event-content h3 {
          font-size: 1.1rem;
          margin-bottom: 12px;
          color: var(--text-primary);
        }
        
        .event-meta {
          display: flex;
          flex-direction: column;
          gap: 8px;
          margin-bottom: 16px;
        }
        
        .event-meta span {
          display: flex;
          align-items: center;
          gap: 8px;
          color: var(--text-secondary);
          font-size: 0.85rem;
        }
        
        .event-footer {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding-top: 16px;
          border-top: 1px solid var(--border-color);
        }
        
        .event-registrations {
          display: flex;
          align-items: center;
          gap: 6px;
          color: var(--text-muted);
          font-size: 0.85rem;
        }
        
        .event-points {
          background: rgba(0, 217, 255, 0.1);
          color: var(--accent-primary);
          padding: 4px 10px;
          border-radius: 20px;
          font-size: 0.8rem;
          font-weight: 500;
        }
        
        /* Leaderboard Section */
        .leaderboard-section {
          padding: 100px 0;
          background: var(--bg-secondary);
        }
        
        .leaderboard-card {
          background: var(--card-bg);
          border: 1px solid var(--border-color);
          border-radius: var(--radius-xl);
          padding: 32px;
        }
        
        .leaderboard-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 32px;
        }
        
        .leaderboard-header h2 {
          font-size: 1.5rem;
          margin-bottom: 4px;
        }
        
        .leaderboard-header p {
          color: var(--text-secondary);
        }
        
        .leaderboard-list {
          display: flex;
          flex-direction: column;
          gap: 12px;
        }
        
        .leaderboard-item {
          display: flex;
          align-items: center;
          gap: 16px;
          padding: 16px;
          background: var(--bg-tertiary);
          border-radius: var(--radius-md);
        }
        
        .rank {
          width: 32px;
          height: 32px;
          display: flex;
          align-items: center;
          justify-content: center;
          border-radius: 50%;
          font-weight: 700;
          font-size: 0.9rem;
        }
        
        .rank-1 { background: linear-gradient(135deg, #ffd700, #ffb800); color: #000; }
        .rank-2 { background: linear-gradient(135deg, #c0c0c0, #a0a0a0); color: #000; }
        .rank-3 { background: linear-gradient(135deg, #cd7f32, #a06020); color: #fff; }
        .rank-4, .rank-5 { background: var(--bg-primary); color: var(--text-secondary); }
        
        .leaderboard-item .user-avatar {
          width: 48px;
          height: 48px;
          border-radius: 50%;
          background: var(--accent-gradient);
          display: flex;
          align-items: center;
          justify-content: center;
          color: white;
          font-weight: 600;
          overflow: hidden;
        }
        
        .leaderboard-item .user-avatar img {
          width: 100%;
          height: 100%;
          object-fit: cover;
        }
        
        .user-info {
          flex: 1;
          display: flex;
          flex-direction: column;
        }
        
        .user-name {
          font-weight: 600;
          color: var(--text-primary);
        }
        
        .user-stats {
          font-size: 0.85rem;
          color: var(--text-muted);
        }
        
        .user-points {
          font-weight: 700;
          color: var(--accent-primary);
        }
        
        /* CTA Section */
        .cta-section {
          padding: 100px 0;
        }
        
        .cta-card {
          background: var(--accent-gradient);
          border-radius: var(--radius-xl);
          padding: 60px;
          text-align: center;
        }
        
        .cta-card h2 {
          font-size: 2.5rem;
          color: white;
          margin-bottom: 16px;
        }
        
        .cta-card p {
          color: rgba(255, 255, 255, 0.8);
          font-size: 1.1rem;
          margin-bottom: 32px;
        }
        
        .cta-actions {
          display: flex;
          justify-content: center;
          gap: 16px;
        }
        
        .cta-actions .btn-primary {
          background: white;
          color: var(--accent-secondary);
        }
        
        .cta-actions .btn-ghost {
          color: white;
          border: 2px solid rgba(255, 255, 255, 0.3);
        }
        
        .cta-actions .btn-ghost:hover {
          background: rgba(255, 255, 255, 0.1);
        }
        
        /* Responsive */
        @media (max-width: 992px) {
          .hero-title {
            font-size: 3rem;
          }
          
          .features-grid {
            grid-template-columns: repeat(2, 1fr);
          }
          
          .events-grid {
            grid-template-columns: repeat(2, 1fr);
          }
        }
        
        @media (max-width: 768px) {
          .hero-section {
            padding: 60px 0;
            min-height: auto;
          }
          
          .hero-title {
            font-size: 2.5rem;
          }
          
          .hero-description {
            font-size: 1.1rem;
          }
          
          .hero-actions {
            flex-direction: column;
          }
          
          .hero-stats {
            gap: 24px;
          }
          
          .section-header {
            flex-direction: column;
            align-items: flex-start;
            gap: 16px;
          }
          
          .features-grid,
          .events-grid {
            grid-template-columns: 1fr;
          }
          
          .leaderboard-header {
            flex-direction: column;
            align-items: flex-start;
            gap: 16px;
          }
          
          .cta-card {
            padding: 40px 24px;
          }
          
          .cta-card h2 {
            font-size: 1.75rem;
          }
          
          .cta-actions {
            flex-direction: column;
          }
        }
        
        @keyframes float {
          0%, 100% { transform: translate(0, 0); }
          50% { transform: translate(30px, 30px); }
        }
      `}</style>
    </div>
  );
};

export default Home;

