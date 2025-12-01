import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { eventsAPI } from '../../services/api';
import { ArrowLeft, Users, CheckCircle, Star, Download } from 'lucide-react';

const EventAnalytics = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [event, setEvent] = useState(null);
  const [registrations, setRegistrations] = useState([]);
  const [attendance, setAttendance] = useState([]);
  const [feedback, setFeedback] = useState({ feedback: [], stats: null });
  const [loading, setLoading] = useState(true);

  useEffect(() => { loadData(); }, [id]);

  const loadData = async () => {
    try {
      const [eventRes, regRes, attRes, feedRes] = await Promise.all([
        eventsAPI.getOne(id),
        eventsAPI.getRegistrations(id),
        eventsAPI.getAttendance(id),
        eventsAPI.getFeedback(id)
      ]);
      setEvent(eventRes.data.data);
      setRegistrations(regRes.data.data || []);
      setAttendance(attRes.data.data || []);
      setFeedback(feedRes.data.data || { feedback: [], stats: null });
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <div className="loading-state"><div className="spinner"></div></div>;
  if (!event) return null;

  const attendanceRate = registrations.length > 0 ? ((attendance.length / registrations.length) * 100).toFixed(1) : 0;

  return (
    <div className="event-analytics-page">
      <div className="container py-4">
        <button className="back-btn" onClick={() => navigate('/admin/events')}>
          <ArrowLeft size={20} /> Back to Events
        </button>
        
        <div className="page-header">
          <div>
            <h1 className="page-title">{event.title}</h1>
            <p className="page-subtitle">Event Analytics & Reports</p>
          </div>
        </div>

        <div className="stats-grid">
          <div className="stat-card">
            <Users size={24} />
            <div>
              <span className="stat-value">{registrations.length}</span>
              <span className="stat-label">Registrations</span>
            </div>
          </div>
          <div className="stat-card">
            <CheckCircle size={24} />
            <div>
              <span className="stat-value">{attendance.length}</span>
              <span className="stat-label">Attendance</span>
            </div>
          </div>
          <div className="stat-card">
            <Star size={24} />
            <div>
              <span className="stat-value">{attendanceRate}%</span>
              <span className="stat-label">Attendance Rate</span>
            </div>
          </div>
          <div className="stat-card">
            <Star size={24} />
            <div>
              <span className="stat-value">{feedback.stats?.average?.toFixed(1) || '-'}</span>
              <span className="stat-label">Avg Rating</span>
            </div>
          </div>
        </div>

        <div className="content-grid">
          <div className="card">
            <h3>Registrations ({registrations.length})</h3>
            <div className="list">
              {registrations.slice(0, 10).map(reg => (
                <div key={reg.id} className="list-item">
                  <div className="avatar">{reg.name?.charAt(0)}</div>
                  <div>
                    <strong>{reg.name}</strong>
                    <span>{reg.email}</span>
                  </div>
                  <span className={`status ${reg.status}`}>{reg.status}</span>
                </div>
              ))}
              {registrations.length === 0 && <p className="empty">No registrations yet</p>}
            </div>
          </div>

          <div className="card">
            <h3>Recent Feedback ({feedback.feedback?.length || 0})</h3>
            <div className="list">
              {feedback.feedback?.slice(0, 5).map(fb => (
                <div key={fb.id} className="feedback-item">
                  <div className="rating">{'★'.repeat(fb.overall_rating)}{'☆'.repeat(5 - fb.overall_rating)}</div>
                  <p>{fb.comments || 'No comments'}</p>
                  <span>{fb.is_anonymous ? 'Anonymous' : fb.user_name}</span>
                </div>
              ))}
              {(!feedback.feedback || feedback.feedback.length === 0) && <p className="empty">No feedback yet</p>}
            </div>
          </div>
        </div>
      </div>
      <style>{`
        .event-analytics-page { min-height: calc(100vh - 70px); }
        .back-btn { display: inline-flex; align-items: center; gap: 8px; color: var(--text-secondary); background: none; border: none; cursor: pointer; margin-bottom: 24px; }
        .back-btn:hover { color: var(--accent-primary); }
        .stats-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 20px; margin-bottom: 32px; }
        .stat-card { display: flex; align-items: center; gap: 16px; padding: 24px; background: var(--card-bg); border: 1px solid var(--border-color); border-radius: var(--radius-lg); }
        .stat-card svg { color: var(--accent-primary); }
        .stat-value { display: block; font-size: 1.75rem; font-weight: 700; color: var(--text-primary); }
        .stat-label { color: var(--text-muted); font-size: 0.85rem; }
        .content-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 24px; }
        .card { background: var(--card-bg); border: 1px solid var(--border-color); border-radius: var(--radius-lg); padding: 24px; }
        .card h3 { margin-bottom: 20px; font-size: 1.1rem; }
        .list { display: flex; flex-direction: column; gap: 12px; }
        .list-item { display: flex; align-items: center; gap: 12px; padding: 12px; background: var(--bg-tertiary); border-radius: var(--radius-md); }
        .avatar { width: 40px; height: 40px; border-radius: 50%; background: var(--accent-gradient); display: flex; align-items: center; justify-content: center; color: white; font-weight: 600; }
        .list-item strong { display: block; color: var(--text-primary); }
        .list-item span { font-size: 0.85rem; color: var(--text-muted); }
        .status { padding: 4px 10px; border-radius: 20px; font-size: 0.75rem; font-weight: 500; margin-left: auto; }
        .status.registered { background: rgba(0, 217, 255, 0.15); color: var(--accent-primary); }
        .status.attended { background: rgba(16, 185, 129, 0.15); color: var(--success); }
        .feedback-item { padding: 12px; background: var(--bg-tertiary); border-radius: var(--radius-md); }
        .feedback-item .rating { color: #ffc107; margin-bottom: 8px; }
        .feedback-item p { color: var(--text-secondary); font-size: 0.9rem; margin-bottom: 8px; }
        .feedback-item span { color: var(--text-muted); font-size: 0.8rem; }
        .empty { color: var(--text-muted); text-align: center; padding: 20px; }
        .loading-state { display: flex; justify-content: center; padding: 100px; }
        @media (max-width: 992px) { .stats-grid { grid-template-columns: repeat(2, 1fr); } .content-grid { grid-template-columns: 1fr; } }
        @media (max-width: 576px) { .stats-grid { grid-template-columns: 1fr; } }
      `}</style>
    </div>
  );
};

export default EventAnalytics;

