import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { analyticsAPI } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { Calendar, Users, CheckCircle, Star, TrendingUp, Plus, Settings, BarChart2 } from 'lucide-react';
import { Chart as ChartJS, ArcElement, Tooltip, Legend, CategoryScale, LinearScale, BarElement, LineElement, PointElement } from 'chart.js';
import { Doughnut, Bar, Line } from 'react-chartjs-2';

ChartJS.register(ArcElement, Tooltip, Legend, CategoryScale, LinearScale, BarElement, LineElement, PointElement);

const AdminDashboard = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => { loadStats(); }, []);

  const loadStats = async () => {
    try {
      const response = await analyticsAPI.overview();
      setStats(response.data.data);
    } catch (error) {
      console.error('Error loading stats:', error);
    } finally {
      setLoading(false);
    }
  };

  const quickActions = [
    { to: '/admin/events/create', icon: Plus, label: 'Create Event', color: '#00d9ff' },
    { to: '/admin/events', icon: Calendar, label: 'Manage Events', color: '#7c3aed' },
    { to: '/admin/users', icon: Users, label: 'Manage Users', color: '#10b981' },
    { to: '/admin/announcements', icon: Settings, label: 'Announcements', color: '#f59e0b' }
  ];

  const statCards = [
    { icon: Calendar, label: 'Total Events', value: stats?.total_events || 0, color: '#00d9ff' },
    { icon: Users, label: 'Total Users', value: stats?.total_users || 0, color: '#7c3aed' },
    { icon: CheckCircle, label: 'Registrations', value: stats?.total_registrations || 0, color: '#10b981' },
    { icon: Star, label: 'Avg Rating', value: stats?.average_rating?.toFixed(1) || '0.0', color: '#f59e0b' }
  ];

  return (
    <div className="admin-dashboard">
      <div className="container py-4">
        <div className="page-header">
          <div>
            <h1 className="page-title">Admin Dashboard</h1>
            <p className="page-subtitle">Welcome back, {user?.name}</p>
          </div>
          <Link to="/admin/events/create" className="btn btn-primary">
            <Plus size={18} /> Create Event
          </Link>
        </div>

        {/* Quick Actions */}
        <div className="quick-actions">
          {quickActions.map((action, index) => (
            <Link key={index} to={action.to} className="action-card" style={{ '--accent': action.color }}>
              <div className="action-icon"><action.icon size={24} /></div>
              <span>{action.label}</span>
            </Link>
          ))}
        </div>

        {/* Stats */}
        {loading ? (
          <div className="loading-state"><div className="spinner"></div></div>
        ) : (
          <>
            <div className="stats-grid">
              {statCards.map((stat, index) => (
                <div key={index} className="stat-card" style={{ '--accent': stat.color }}>
                  <div className="stat-icon"><stat.icon size={24} /></div>
                  <div className="stat-content">
                    <span className="stat-value">{stat.value}</span>
                    <span className="stat-label">{stat.label}</span>
                  </div>
                </div>
              ))}
            </div>

            {/* Charts */}
            <div className="charts-grid">
              <div className="chart-card">
                <h3>Events by Status</h3>
                <div className="chart-container">
                  {stats?.events_by_status && (
                    <Doughnut data={{
                      labels: stats.events_by_status.map(s => s.status),
                      datasets: [{
                        data: stats.events_by_status.map(s => s.count),
                        backgroundColor: ['#00d9ff', '#10b981', '#7c3aed', '#f59e0b', '#ef4444', '#6b7280']
                      }]
                    }} options={{ plugins: { legend: { position: 'bottom', labels: { color: '#a0a0b8' } } } }} />
                  )}
                </div>
              </div>

              <div className="chart-card">
                <h3>Top Events</h3>
                <div className="top-events-list">
                  {stats?.top_events?.map((event, index) => (
                    <div key={event.id} className="top-event-item">
                      <span className="rank">{index + 1}</span>
                      <div className="event-info">
                        <span className="event-title">{event.title}</span>
                        <span className="event-date">{new Date(event.start_date).toLocaleDateString()}</span>
                      </div>
                      <span className="event-count">{event.registration_count} registrations</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </>
        )}
      </div>
      <style>{`
        .admin-dashboard { min-height: calc(100vh - 70px); }
        .page-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 32px; }
        .quick-actions { display: grid; grid-template-columns: repeat(4, 1fr); gap: 16px; margin-bottom: 32px; }
        .action-card { display: flex; align-items: center; gap: 16px; padding: 20px; background: var(--card-bg); border: 1px solid var(--border-color); border-radius: var(--radius-lg); text-decoration: none; color: var(--text-primary); transition: all var(--transition-fast); }
        .action-card:hover { border-color: var(--accent); transform: translateY(-2px); }
        .action-icon { width: 48px; height: 48px; background: linear-gradient(135deg, var(--accent), color-mix(in srgb, var(--accent) 70%, black)); border-radius: var(--radius-md); display: flex; align-items: center; justify-content: center; color: white; }
        .stats-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 20px; margin-bottom: 32px; }
        .stat-card { display: flex; align-items: center; gap: 20px; padding: 24px; background: var(--card-bg); border: 1px solid var(--border-color); border-radius: var(--radius-lg); }
        .stat-icon { width: 56px; height: 56px; background: linear-gradient(135deg, var(--accent), color-mix(in srgb, var(--accent) 70%, black)); border-radius: var(--radius-md); display: flex; align-items: center; justify-content: center; color: white; }
        .stat-content { display: flex; flex-direction: column; }
        .stat-value { font-size: 1.75rem; font-weight: 700; color: var(--text-primary); }
        .stat-label { color: var(--text-muted); font-size: 0.85rem; }
        .charts-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 24px; }
        .chart-card { background: var(--card-bg); border: 1px solid var(--border-color); border-radius: var(--radius-lg); padding: 24px; }
        .chart-card h3 { margin-bottom: 20px; font-size: 1.1rem; }
        .chart-container { max-height: 300px; display: flex; justify-content: center; }
        .top-events-list { display: flex; flex-direction: column; gap: 12px; }
        .top-event-item { display: flex; align-items: center; gap: 12px; padding: 12px; background: var(--bg-tertiary); border-radius: var(--radius-md); }
        .rank { width: 28px; height: 28px; background: var(--accent-gradient); color: white; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-weight: 700; font-size: 0.85rem; }
        .event-info { flex: 1; }
        .event-title { display: block; font-weight: 500; color: var(--text-primary); }
        .event-date { font-size: 0.8rem; color: var(--text-muted); }
        .event-count { color: var(--accent-primary); font-weight: 600; font-size: 0.9rem; }
        .loading-state { display: flex; justify-content: center; padding: 60px; }
        @media (max-width: 992px) { .quick-actions, .stats-grid { grid-template-columns: repeat(2, 1fr); } .charts-grid { grid-template-columns: 1fr; } }
        @media (max-width: 576px) { .quick-actions, .stats-grid { grid-template-columns: 1fr; } }
      `}</style>
    </div>
  );
};

export default AdminDashboard;

