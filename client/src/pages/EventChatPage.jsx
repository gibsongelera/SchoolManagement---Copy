import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { eventsAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import EventChat from '../components/EventChat';
import { ArrowLeft, Calendar, MapPin, Users } from 'lucide-react';
import { format } from 'date-fns';
import toast from 'react-hot-toast';

const EventChatPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/login', { state: { from: `/events/${id}/chat` } });
      return;
    }
    loadEvent();
  }, [id, isAuthenticated]);

  const loadEvent = async () => {
    try {
      const response = await eventsAPI.getOne(id);
      const eventData = response.data.data;
      
      // Check if user is registered
      if (!eventData.user_registration || eventData.user_registration.status === 'cancelled') {
        toast.error('You must be registered for this event to access the chat');
        navigate(`/events/${id}`);
        return;
      }
      
      setEvent(eventData);
    } catch (error) {
      console.error('Error loading event:', error);
      toast.error('Event not found');
      navigate('/events');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="loading-container">
        <div className="spinner"></div>
      </div>
    );
  }

  if (!event) return null;

  return (
    <div className="event-chat-page">
      <div className="container py-4">
        <div className="chat-layout">
          {/* Sidebar */}
          <div className="chat-sidebar">
            <Link to={`/events/${id}`} className="back-link">
              <ArrowLeft size={20} />
              Back to Event
            </Link>

            <div className="event-card">
              {event.image && (
                <div className="event-image">
                  <img src={event.image} alt={event.title} />
                </div>
              )}
              <div className="event-info">
                <h2>{event.title}</h2>
                {event.organization_name && (
                  <p className="organizer">by {event.organization_name}</p>
                )}
                
                <div className="event-meta">
                  <div className="meta-item">
                    <Calendar size={16} />
                    <span>{format(new Date(event.start_date), 'MMM d, yyyy')}</span>
                  </div>
                  <div className="meta-item">
                    <MapPin size={16} />
                    <span>{event.location}</span>
                  </div>
                  <div className="meta-item">
                    <Users size={16} />
                    <span>{event.registration_count} registered</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="chat-rules">
              <h4>Chat Guidelines</h4>
              <ul>
                <li>Be respectful to all participants</li>
                <li>Stay on topic related to the event</li>
                <li>No spam or inappropriate content</li>
                <li>Report any issues to the organizers</li>
              </ul>
            </div>
          </div>

          {/* Main Chat Area */}
          <div className="chat-main">
            <EventChat
              eventId={id}
              eventTitle={event.title}
              onClose={() => navigate(`/events/${id}`)}
            />
          </div>
        </div>
      </div>

      <style>{`
        .event-chat-page {
          min-height: calc(100vh - 70px);
        }

        .loading-container {
          display: flex;
          justify-content: center;
          padding: 100px 0;
        }

        .chat-layout {
          display: grid;
          grid-template-columns: 320px 1fr;
          gap: 24px;
          height: calc(100vh - 150px);
        }

        .chat-sidebar {
          display: flex;
          flex-direction: column;
          gap: 20px;
        }

        .back-link {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          color: var(--text-secondary);
          font-size: 0.9rem;
        }

        .back-link:hover {
          color: var(--accent-primary);
        }

        .event-card {
          background: var(--card-bg);
          border: 1px solid var(--border-color);
          border-radius: var(--radius-lg);
          overflow: hidden;
        }

        .event-image {
          height: 160px;
          overflow: hidden;
        }

        .event-image img {
          width: 100%;
          height: 100%;
          object-fit: cover;
        }

        .event-info {
          padding: 20px;
        }

        .event-info h2 {
          font-size: 1.1rem;
          margin-bottom: 4px;
        }

        .organizer {
          color: var(--text-secondary);
          font-size: 0.85rem;
          margin-bottom: 16px;
        }

        .event-meta {
          display: flex;
          flex-direction: column;
          gap: 10px;
        }

        .meta-item {
          display: flex;
          align-items: center;
          gap: 10px;
          color: var(--text-secondary);
          font-size: 0.85rem;
        }

        .meta-item svg {
          color: var(--accent-primary);
          flex-shrink: 0;
        }

        .chat-rules {
          background: var(--card-bg);
          border: 1px solid var(--border-color);
          border-radius: var(--radius-lg);
          padding: 20px;
        }

        .chat-rules h4 {
          font-size: 0.9rem;
          margin-bottom: 12px;
          color: var(--text-primary);
        }

        .chat-rules ul {
          list-style: none;
          padding: 0;
          margin: 0;
        }

        .chat-rules li {
          position: relative;
          padding-left: 16px;
          margin-bottom: 8px;
          font-size: 0.85rem;
          color: var(--text-secondary);
          line-height: 1.4;
        }

        .chat-rules li::before {
          content: '•';
          position: absolute;
          left: 0;
          color: var(--accent-primary);
        }

        .chat-main {
          height: 100%;
        }

        @media (max-width: 992px) {
          .chat-layout {
            grid-template-columns: 1fr;
            height: auto;
          }

          .chat-sidebar {
            order: 1;
          }

          .chat-main {
            order: 0;
            height: 70vh;
          }
        }
      `}</style>
    </div>
  );
};

export default EventChatPage;

