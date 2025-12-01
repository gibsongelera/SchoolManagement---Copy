import { useState, useEffect, useCallback, useMemo } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { eventsAPI, feedbackAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { 
  Calendar, MapPin, Clock, Users, Star, ArrowLeft, 
  Share2, Heart, MessageCircle, Award, QrCode, Check,
  AlertCircle, X, MessageSquare, Copy, Download
} from 'lucide-react';
import { format, formatDistanceToNow } from 'date-fns';
import toast from 'react-hot-toast';

const EventDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, isAuthenticated, canScanAttendance } = useAuth();
  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [registering, setRegistering] = useState(false);
  const [showFeedbackModal, setShowFeedbackModal] = useState(false);
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [feedback, setFeedback] = useState({ rating: 5, comments: '', is_anonymous: false });
  const [currentTime, setCurrentTime] = useState(new Date());

  useEffect(() => {
    loadEvent();
  }, [id]);
  
  // Update current time every minute for QR window check
  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentTime(new Date());
    }, 60000); // Update every minute
    
    return () => clearInterval(interval);
  }, []);

  const loadEvent = async () => {
    try {
      const response = await eventsAPI.getOne(id);
      setEvent(response.data.data);
    } catch (error) {
      console.error('Error loading event:', error);
      toast.error('Event not found');
      navigate('/events');
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async () => {
    if (!isAuthenticated) {
      navigate('/login', { state: { from: `/events/${id}` } });
      return;
    }

    setRegistering(true);
    try {
      await eventsAPI.register(id);
      toast.success('Successfully registered for event!');
      loadEvent();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Registration failed');
    } finally {
      setRegistering(false);
    }
  };

  const handleCancelRegistration = async () => {
    setShowCancelModal(false);
    setRegistering(true);
    try {
      await eventsAPI.cancelRegistration(id);
      toast.success('Registration cancelled');
      loadEvent();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to cancel');
    } finally {
      setRegistering(false);
    }
  };
  
  const handleShare = async () => {
    const shareData = {
      title: event?.title,
      text: `Check out this event: ${event?.title}`,
      url: window.location.href
    };
    
    try {
      if (navigator.share) {
        await navigator.share(shareData);
      } else {
        // Fallback to clipboard
        await navigator.clipboard.writeText(window.location.href);
        toast.success('Link copied to clipboard!');
      }
    } catch (error) {
      // User cancelled or error
      if (error.name !== 'AbortError') {
        await navigator.clipboard.writeText(window.location.href);
        toast.success('Link copied to clipboard!');
      }
    }
  };

  const handleSubmitFeedback = async (e) => {
    e.preventDefault();
    try {
      await feedbackAPI.create({
        event_id: id,
        overall_rating: feedback.rating,
        comments: feedback.comments,
        is_anonymous: feedback.is_anonymous
      });
      toast.success('Thank you for your feedback!');
      setShowFeedbackModal(false);
      loadEvent();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to submit feedback');
    }
  };

  const getStatusInfo = (status) => {
    const info = {
      pending: { color: 'warning', label: 'Pending Approval' },
      approved: { color: 'success', label: 'Upcoming' },
      ongoing: { color: 'primary', label: 'Happening Now' },
      completed: { color: 'secondary', label: 'Completed' },
      cancelled: { color: 'danger', label: 'Cancelled' }
    };
    return info[status] || { color: 'secondary', label: status };
  };

  if (loading) {
    return (
      <div className="loading-container">
        <div className="spinner"></div>
      </div>
    );
  }

  if (!event) return null;

  const statusInfo = getStatusInfo(event.status);
  const isRegistered = event.user_registration?.status && event.user_registration.status !== 'cancelled';
  const hasAttended = !!event.user_attendance;
  const canRegister = ['approved', 'ongoing'].includes(event.status) && !isRegistered;
  const canGiveFeedback = hasAttended && !event.user_has_feedback && event.status === 'completed';
  
  // Calculate QR window using reactive currentTime state
  const startDateObj = new Date(event.start_date);
  const endDateObj = new Date(event.end_date);
  const QR_EARLY_MINUTES = 30;
  const qrWindowStart = new Date(startDateObj.getTime() - QR_EARLY_MINUTES * 60 * 1000);
  const qrWindowEnd = endDateObj;
  const isQrWindow = currentTime >= qrWindowStart && currentTime <= qrWindowEnd;
  const qrWindowCountdown = qrWindowStart > currentTime 
    ? formatDistanceToNow(qrWindowStart, { addSuffix: true })
    : null;
  
  // Calculate spots left
  const spotsLeft = event.max_participants 
    ? Math.max(0, event.max_participants - (event.registration_count || 0))
    : null;

  return (
    <div className="event-detail-page">
      <div className="container py-4">
        <Link to="/events" className="back-link">
          <ArrowLeft size={20} />
          Back to Events
        </Link>

        <div className="event-layout">
          {/* Main Content */}
          <div className="event-main">
            {/* Hero */}
            <div className="event-hero">
              {event.image ? (
                <img src={event.image} alt={event.title} />
              ) : (
                <div className="event-placeholder">
                  <Calendar size={64} />
                </div>
              )}
              <div className="hero-overlay">
                <span className={`status-badge status-${statusInfo.color}`}>
                  {statusInfo.label}
                </span>
              </div>
            </div>

            {/* Content */}
            <div className="event-content">
              <div className="event-header">
                <div>
                  {event.category_name && (
                    <span 
                      className="category-badge"
                      style={{ background: event.category_color }}
                    >
                      {event.category_name}
                    </span>
                  )}
                  <h1>{event.title}</h1>
                  {event.organization_name && (
                    <p className="organizer">by {event.organization_name}</p>
                  )}
                </div>
                <div className="event-actions">
                  <button 
                    className="btn-icon" 
                    title="Share event" 
                    onClick={handleShare}
                    aria-label="Share this event"
                  >
                    <Share2 size={20} />
                  </button>
                </div>
              </div>

              <div className="event-meta">
                <div className="meta-item">
                  <Calendar size={20} />
                  <div>
                    <strong>{format(new Date(event.start_date), 'EEEE, MMMM d, yyyy')}</strong>
                    <span>{format(new Date(event.start_date), 'h:mm a')} - {format(new Date(event.end_date), 'h:mm a')}</span>
                  </div>
                </div>
                <div className="meta-item">
                  <MapPin size={20} />
                  <div>
                    <strong>{event.location}</strong>
                    {event.venue_details && <span>{event.venue_details}</span>}
                  </div>
                </div>
                <div className="meta-item">
                  <Users size={20} />
                  <div>
                    <strong>{event.registration_count || 0} Registered</strong>
                    {spotsLeft !== null && (
                      <span className={spotsLeft <= 5 ? 'spots-warning' : ''}>
                        {spotsLeft === 0 ? 'Event is full' : `${spotsLeft} spot${spotsLeft !== 1 ? 's' : ''} left`}
                      </span>
                    )}
                    {!event.max_participants && <span>Unlimited spots</span>}
                  </div>
                </div>
                <div className="meta-item">
                  <Award size={20} />
                  <div>
                    <strong>+{event.points_reward} Points</strong>
                    <span>For attending</span>
                  </div>
                </div>
              </div>

              <div className="event-description">
                <h2>About This Event</h2>
                <div className="description-content">
                  {event.description || 'No description provided.'}
                </div>
              </div>

              {/* Feedback Section */}
              {event.average_rating && (
                <div className="feedback-summary">
                  <h2>Feedback</h2>
                  <div className="rating-overview">
                    <div className="rating-score">
                      <span className="score">{Number(event.average_rating).toFixed(1)}</span>
                      <div className="stars">
                        {[1, 2, 3, 4, 5].map(star => (
                          <Star
                            key={star}
                            size={20}
                            fill={star <= Math.round(event.average_rating) ? '#ffc107' : 'none'}
                            color={star <= Math.round(event.average_rating) ? '#ffc107' : 'var(--text-muted)'}
                          />
                        ))}
                      </div>
                      <span className="count">{event.feedback_count} reviews</span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Sidebar */}
          <div className="event-sidebar">
            <div className="sidebar-card">
              <h3>Registration</h3>
              
              {isRegistered ? (
                <div className="registration-status">
                  <div className="status-icon success">
                    <Check size={24} />
                  </div>
                  <p>You're registered!</p>
                  <span className="status-label">
                    Status: {event.user_registration.status}
                  </span>
                  
                  {hasAttended && (
                    <div className="attended-badge">
                      <QrCode size={16} />
                      Attendance Verified
                    </div>
                  )}
                  
                  {!hasAttended && event.status !== 'completed' && (
                    <button 
                      className="btn btn-outline-danger w-100 mt-3"
                      onClick={() => setShowCancelModal(true)}
                      disabled={registering}
                    >
                      Cancel Registration
                    </button>
                  )}
                </div>
              ) : canRegister ? (
                <>
                  {event.registration_deadline && (
                    <p className="deadline">
                      <Clock size={16} />
                      Register by {format(new Date(event.registration_deadline), 'MMM d, yyyy')}
                    </p>
                  )}
                  <button 
                    className="btn btn-primary w-100"
                    onClick={handleRegister}
                    disabled={registering}
                  >
                    {registering ? 'Registering...' : 'Register Now'}
                  </button>
                </>
              ) : (
                <div className="registration-closed">
                  <AlertCircle size={20} />
                  <span>Registration not available</span>
                </div>
              )}

              {canGiveFeedback && (
                <button 
                  className="btn btn-outline-primary w-100 mt-3"
                  onClick={() => setShowFeedbackModal(true)}
                >
                  <Star size={18} />
                  Give Feedback
                </button>
              )}

              {isRegistered && (
                <Link 
                  to={`/events/${id}/chat`}
                  className="btn btn-ghost w-100 mt-3"
                  style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}
                >
                  <MessageSquare size={18} />
                  Event Chat
                </Link>
              )}
            </div>

            {/* Attendance QR for admins/faculty */}
            {canScanAttendance() && (
              <div className="sidebar-card">
                <h3>Attendance QR</h3>
                {event.qr_code ? (
                  isQrWindow ? (
                    <>
                      <div className="qr-preview">
                        <img src={event.qr_code} alt={`${event.title} QR`} />
                      </div>
                      <a
                        href={event.qr_code}
                        download={`event-${event.id}-qr.png`}
                        className="btn btn-outline-primary w-100 mt-3"
                      >
                        <QrCode size={18} />
                        Download QR
                      </a>
                      <p className="qr-tip">
                        QR is active from {format(qrWindowStart, 'MMM d, h:mm a')} to{' '}
                        {format(qrWindowEnd, 'MMM d, h:mm a')}
                      </p>
                    </>
                  ) : (
                    <div className="qr-unavailable">
                      <AlertCircle size={18} />
                      <div>
                        <strong>QR not active yet</strong>
                        <p>
                          Available from {format(qrWindowStart, 'MMM d, h:mm a')} until{' '}
                          {format(qrWindowEnd, 'MMM d, h:mm a')}
                        </p>
                      </div>
                    </div>
                  )
                ) : (
                  <div className="qr-unavailable">
                    <AlertCircle size={18} />
                    <span>QR code not generated yet.</span>
                  </div>
                )}
              </div>
            )}

            {/* Organizer Info */}
            {event.organization_name && (
              <div className="sidebar-card">
                <h3>Organizer</h3>
                <div className="organizer-info">
                  <div className="org-avatar">
                    {event.organization_logo ? (
                      <img src={event.organization_logo} alt={event.organization_name} />
                    ) : (
                      <span>{event.organization_name.charAt(0)}</span>
                    )}
                  </div>
                  <div>
                    <strong>{event.organization_name}</strong>
                    {event.creator_name && <span>Created by {event.creator_name}</span>}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Cancel Registration Modal */}
      {showCancelModal && (
        <div className="modal-overlay" onClick={() => setShowCancelModal(false)}>
          <div className="modal-content modal-sm" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Cancel Registration?</h3>
              <button className="btn-close" onClick={() => setShowCancelModal(false)}>
                <X size={20} />
              </button>
            </div>
            <div className="modal-body">
              <p>Are you sure you want to cancel your registration for this event?</p>
              <p className="text-muted" style={{ fontSize: '0.9rem' }}>
                You may lose your spot and will need to register again if available.
              </p>
            </div>
            <div className="modal-footer">
              <button 
                type="button" 
                className="btn btn-ghost" 
                onClick={() => setShowCancelModal(false)}
              >
                Keep Registration
              </button>
              <button 
                type="button" 
                className="btn btn-danger" 
                onClick={handleCancelRegistration}
                disabled={registering}
              >
                {registering ? 'Cancelling...' : 'Yes, Cancel'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Feedback Modal */}
      {showFeedbackModal && (
        <div className="modal-overlay" onClick={() => setShowFeedbackModal(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Rate This Event</h3>
              <button className="btn-close" onClick={() => setShowFeedbackModal(false)}>
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleSubmitFeedback}>
              <div className="modal-body">
                <div className="rating-input">
                  <label>Your Rating</label>
                  <div className="stars-input">
                    {[1, 2, 3, 4, 5].map(star => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setFeedback({ ...feedback, rating: star })}
                      >
                        <Star
                          size={32}
                          fill={star <= feedback.rating ? '#ffc107' : 'none'}
                          color={star <= feedback.rating ? '#ffc107' : 'var(--text-muted)'}
                        />
                      </button>
                    ))}
                  </div>
                </div>
                
                <div className="form-group">
                  <label className="form-label">Comments (optional)</label>
                  <textarea
                    className="form-control"
                    rows={4}
                    placeholder="Share your experience..."
                    value={feedback.comments}
                    onChange={(e) => setFeedback({ ...feedback, comments: e.target.value })}
                  />
                </div>
                
                <label className="checkbox-label">
                  <input
                    type="checkbox"
                    checked={feedback.is_anonymous}
                    onChange={(e) => setFeedback({ ...feedback, is_anonymous: e.target.checked })}
                  />
                  <span>Submit anonymously</span>
                </label>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-ghost" onClick={() => setShowFeedbackModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Submit Feedback
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <style>{`
        .event-detail-page {
          min-height: calc(100vh - 70px);
        }
        
        .loading-container {
          display: flex;
          justify-content: center;
          padding: 100px 0;
        }
        
        .back-link {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          color: var(--text-secondary);
          margin-bottom: 24px;
        }
        
        .back-link:hover {
          color: var(--accent-primary);
        }
        
        .event-layout {
          display: grid;
          grid-template-columns: 1fr 360px;
          gap: 32px;
        }
        
        .event-hero {
          position: relative;
          height: 400px;
          border-radius: var(--radius-xl);
          overflow: hidden;
          background: var(--bg-tertiary);
        }
        
        .event-hero img {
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
        
        .hero-overlay {
          position: absolute;
          top: 20px;
          right: 20px;
        }
        
        .status-badge {
          padding: 8px 16px;
          border-radius: 20px;
          font-size: 0.85rem;
          font-weight: 600;
        }
        
        .status-success { background: rgba(16, 185, 129, 0.2); color: var(--success); }
        .status-primary { background: rgba(0, 217, 255, 0.2); color: var(--accent-primary); }
        .status-warning { background: rgba(245, 158, 11, 0.2); color: var(--warning); }
        .status-danger { background: rgba(239, 68, 68, 0.2); color: var(--danger); }
        .status-secondary { background: var(--bg-tertiary); color: var(--text-muted); }
        
        .event-content {
          margin-top: 24px;
        }
        
        .event-header {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          margin-bottom: 24px;
        }
        
        .category-badge {
          display: inline-block;
          padding: 4px 12px;
          border-radius: 20px;
          font-size: 0.8rem;
          font-weight: 500;
          color: white;
          margin-bottom: 12px;
        }
        
        .event-header h1 {
          font-size: 2rem;
          margin-bottom: 8px;
        }
        
        .organizer {
          color: var(--text-secondary);
        }
        
        .event-actions {
          display: flex;
          gap: 8px;
        }
        
        .event-meta {
          display: grid;
          grid-template-columns: repeat(2, 1fr);
          gap: 20px;
          padding: 24px;
          background: var(--card-bg);
          border: 1px solid var(--border-color);
          border-radius: var(--radius-lg);
          margin-bottom: 32px;
        }
        
        .meta-item {
          display: flex;
          gap: 16px;
        }
        
        .meta-item svg {
          color: var(--accent-primary);
          flex-shrink: 0;
          margin-top: 4px;
        }
        
        .meta-item strong {
          display: block;
          color: var(--text-primary);
          margin-bottom: 2px;
        }
        
        .meta-item span {
          color: var(--text-secondary);
          font-size: 0.9rem;
        }
        
        .event-description h2 {
          font-size: 1.25rem;
          margin-bottom: 16px;
        }
        
        .description-content {
          color: var(--text-secondary);
          line-height: 1.8;
          white-space: pre-wrap;
        }
        
        .feedback-summary {
          margin-top: 32px;
          padding-top: 32px;
          border-top: 1px solid var(--border-color);
        }
        
        .feedback-summary h2 {
          font-size: 1.25rem;
          margin-bottom: 16px;
        }
        
        .rating-overview {
          display: flex;
          align-items: center;
          gap: 24px;
        }
        
        .rating-score {
          text-align: center;
        }
        
        .rating-score .score {
          font-size: 3rem;
          font-weight: 700;
          color: var(--text-primary);
          display: block;
        }
        
        .rating-score .stars {
          display: flex;
          gap: 4px;
          justify-content: center;
          margin: 8px 0;
        }
        
        .rating-score .count {
          color: var(--text-muted);
          font-size: 0.9rem;
        }
        
        /* Sidebar */
        .event-sidebar {
          display: flex;
          flex-direction: column;
          gap: 24px;
        }
        
        .sidebar-card {
          background: var(--card-bg);
          border: 1px solid var(--border-color);
          border-radius: var(--radius-lg);
          padding: 24px;
        }
        
        .qr-preview {
          display: flex;
          justify-content: center;
          padding: 16px;
          background: var(--bg-tertiary);
          border-radius: var(--radius-md);
          border: 1px dashed var(--border-color);
        }
        
        .qr-preview img {
          width: 180px;
          height: 180px;
          object-fit: contain;
        }
        
        .qr-tip {
          margin-top: 12px;
          font-size: 0.85rem;
          color: var(--text-muted);
          text-align: center;
        }
        
        .qr-unavailable {
          display: flex;
          gap: 12px;
          align-items: flex-start;
          background: var(--bg-tertiary);
          padding: 16px;
          border-radius: var(--radius-md);
          color: var(--text-secondary);
        }
        
        .sidebar-card h3 {
          font-size: 1.1rem;
          margin-bottom: 20px;
        }
        
        .registration-status {
          text-align: center;
        }
        
        .status-icon {
          width: 56px;
          height: 56px;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          margin: 0 auto 16px;
        }
        
        .status-icon.success {
          background: rgba(16, 185, 129, 0.2);
          color: var(--success);
        }
        
        .status-label {
          display: block;
          color: var(--text-muted);
          font-size: 0.9rem;
          margin-top: 8px;
        }
        
        .attended-badge {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          margin-top: 16px;
          padding: 8px 16px;
          background: rgba(0, 217, 255, 0.1);
          color: var(--accent-primary);
          border-radius: 20px;
          font-size: 0.85rem;
          font-weight: 500;
        }
        
        .deadline {
          display: flex;
          align-items: center;
          gap: 8px;
          color: var(--text-muted);
          font-size: 0.9rem;
          margin-bottom: 16px;
        }
        
        .registration-closed {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          padding: 16px;
          background: var(--bg-tertiary);
          border-radius: var(--radius-md);
          color: var(--text-muted);
        }
        
        .organizer-info {
          display: flex;
          align-items: center;
          gap: 16px;
        }
        
        .org-avatar {
          width: 48px;
          height: 48px;
          border-radius: var(--radius-md);
          background: var(--accent-gradient);
          display: flex;
          align-items: center;
          justify-content: center;
          color: white;
          font-weight: 600;
          overflow: hidden;
        }
        
        .org-avatar img {
          width: 100%;
          height: 100%;
          object-fit: cover;
        }
        
        .organizer-info strong {
          display: block;
          color: var(--text-primary);
        }
        
        .organizer-info span {
          color: var(--text-muted);
          font-size: 0.85rem;
        }
        
        /* Modal */
        .modal-overlay {
          position: fixed;
          inset: 0;
          background: rgba(0, 0, 0, 0.7);
          display: flex;
          align-items: center;
          justify-content: center;
          z-index: 1000;
          padding: 20px;
        }
        
        .modal-content {
          background: var(--card-bg);
          border: 1px solid var(--border-color);
          border-radius: var(--radius-xl);
          width: 100%;
          max-width: 480px;
          animation: slideUp 0.3s ease;
        }
        
        .modal-sm {
          max-width: 400px;
        }
        
        .btn-danger {
          background: var(--danger);
          color: white;
          border: none;
        }
        
        .btn-danger:hover {
          background: #dc2626;
        }
        
        .spots-warning {
          color: var(--warning) !important;
          font-weight: 500;
        }
        
        .modal-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 20px 24px;
          border-bottom: 1px solid var(--border-color);
        }
        
        .modal-header h3 {
          margin: 0;
        }
        
        .btn-close {
          background: none;
          border: none;
          color: var(--text-muted);
          cursor: pointer;
        }
        
        .modal-body {
          padding: 24px;
        }
        
        .rating-input {
          margin-bottom: 24px;
        }
        
        .rating-input label {
          display: block;
          margin-bottom: 12px;
          font-weight: 500;
        }
        
        .stars-input {
          display: flex;
          gap: 8px;
        }
        
        .stars-input button {
          background: none;
          border: none;
          cursor: pointer;
          padding: 0;
          transition: transform var(--transition-fast);
        }
        
        .stars-input button:hover {
          transform: scale(1.2);
        }
        
        .checkbox-label {
          display: flex;
          align-items: center;
          gap: 10px;
          cursor: pointer;
          color: var(--text-secondary);
        }
        
        .modal-footer {
          display: flex;
          justify-content: flex-end;
          gap: 12px;
          padding: 20px 24px;
          border-top: 1px solid var(--border-color);
        }
        
        @media (max-width: 992px) {
          .event-layout {
            grid-template-columns: 1fr;
          }
          
          .event-sidebar {
            order: -1;
          }
        }
        
        @media (max-width: 576px) {
          .event-hero {
            height: 250px;
          }
          
          .event-meta {
            grid-template-columns: 1fr;
          }
          
          .event-header h1 {
            font-size: 1.5rem;
          }
        }
      `}</style>
    </div>
  );
};

export default EventDetail;

