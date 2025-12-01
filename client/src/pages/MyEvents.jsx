import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { usersAPI } from '../services/api';
import { Calendar, MapPin, Clock, CheckCircle, XCircle } from 'lucide-react';
import { format } from 'date-fns';

const MyEvents = () => {
  const { user } = useAuth();
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('registered');

  useEffect(() => {
    loadEvents();
  }, [filter, user]);

  const loadEvents = async () => {
    setLoading(true);
    try {
      const response = await usersAPI.getEvents(user.id, filter);
      setEvents(response.data.data || []);
    } catch (error) {
      console.error('Error loading events:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="my-events-page">
      <div className="container py-4">
        <div className="page-header">
          <h1 className="page-title">My Events</h1>
          <p className="page-subtitle">Events you've registered for or attended</p>
        </div>

        <div className="filter-tabs">
          <button className={`tab ${filter === 'registered' ? 'active' : ''}`} onClick={() => setFilter('registered')}>
            Registered
          </button>
          <button className={`tab ${filter === 'attended' ? 'active' : ''}`} onClick={() => setFilter('attended')}>
            Attended
          </button>
        </div>

        {loading ? (
          <div className="loading-state"><div className="spinner"></div></div>
        ) : events.length > 0 ? (
          <div className="events-list">
            {events.map(event => (
              <Link key={event.id} to={`/events/${event.id}`} className="event-card">
                <div className="event-date">
                  <span className="month">{format(new Date(event.start_date), 'MMM')}</span>
                  <span className="day">{format(new Date(event.start_date), 'd')}</span>
                </div>
                <div className="event-info">
                  <h3>{event.title}</h3>
                  <p className="org">{event.organization_name}</p>
                  <div className="event-meta">
                    <span><Clock size={14} /> {format(new Date(event.start_date), 'h:mm a')}</span>
                    <span><MapPin size={14} /> {event.location}</span>
                  </div>
                </div>
                <div className="event-status">
                  {filter === 'attended' || event.registration_status === 'attended' ? (
                    <span className="status attended"><CheckCircle size={16} /> Attended</span>
                  ) : event.registration_status === 'cancelled' ? (
                    <span className="status cancelled"><XCircle size={16} /> Cancelled</span>
                  ) : (
                    <span className="status registered"><CheckCircle size={16} /> Registered</span>
                  )}
                </div>
              </Link>
            ))}
          </div>
        ) : (
          <div className="empty-state">
            <Calendar size={48} />
            <h3>No events found</h3>
            <p>You haven't {filter === 'registered' ? 'registered for' : 'attended'} any events yet.</p>
            <Link to="/events" className="btn btn-primary">Browse Events</Link>
          </div>
        )}
      </div>
      <style>{`
        .my-events-page { min-height: calc(100vh - 70px); }
        .filter-tabs { display: flex; gap: 8px; margin-bottom: 24px; }
        .tab { padding: 10px 24px; background: var(--card-bg); border: 1px solid var(--border-color); border-radius: var(--radius-md); color: var(--text-secondary); cursor: pointer; font-weight: 500; }
        .tab:hover { border-color: var(--border-light); }
        .tab.active { background: var(--accent-primary); border-color: var(--accent-primary); color: white; }
        .events-list { display: flex; flex-direction: column; gap: 16px; }
        .event-card { display: flex; align-items: center; gap: 20px; padding: 20px; background: var(--card-bg); border: 1px solid var(--border-color); border-radius: var(--radius-lg); text-decoration: none; transition: all var(--transition-fast); }
        .event-card:hover { border-color: var(--accent-primary); }
        .event-date { text-align: center; padding: 12px 16px; background: var(--accent-gradient); border-radius: var(--radius-md); color: white; }
        .event-date .month { display: block; font-size: 0.75rem; text-transform: uppercase; }
        .event-date .day { display: block; font-size: 1.5rem; font-weight: 700; }
        .event-info { flex: 1; }
        .event-info h3 { color: var(--text-primary); margin-bottom: 4px; }
        .event-info .org { color: var(--text-muted); font-size: 0.9rem; margin-bottom: 8px; }
        .event-meta { display: flex; gap: 16px; color: var(--text-secondary); font-size: 0.85rem; }
        .event-meta span { display: flex; align-items: center; gap: 4px; }
        .event-status .status { display: flex; align-items: center; gap: 6px; padding: 6px 14px; border-radius: 20px; font-size: 0.85rem; font-weight: 500; }
        .status.registered { background: rgba(0, 217, 255, 0.15); color: var(--accent-primary); }
        .status.attended { background: rgba(16, 185, 129, 0.15); color: var(--success); }
        .status.cancelled { background: rgba(239, 68, 68, 0.15); color: var(--danger); }
        .empty-state { text-align: center; padding: 80px 20px; }
        .empty-state svg { color: var(--text-muted); margin-bottom: 16px; }
        .empty-state h3 { margin-bottom: 8px; }
        .empty-state p { color: var(--text-secondary); margin-bottom: 24px; }
        .loading-state { display: flex; justify-content: center; padding: 60px; }
        @media (max-width: 576px) { .event-card { flex-direction: column; text-align: center; } .event-meta { justify-content: center; } }
      `}</style>
    </div>
  );
};

export default MyEvents;

