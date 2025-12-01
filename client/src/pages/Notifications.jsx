import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { notificationsAPI } from '../services/api';
import { useSocket } from '../context/SocketContext';
import { Bell, Calendar, Award, MessageCircle, Check, Trash2 } from 'lucide-react';
import { format } from 'date-fns';
import toast from 'react-hot-toast';

const Notifications = () => {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const { setUnreadCount } = useSocket();

  useEffect(() => { loadNotifications(); }, [filter]);

  const loadNotifications = async () => {
    try {
      const params = filter === 'unread' ? { unread: true } : {};
      const response = await notificationsAPI.getAll(params);
      setNotifications(response.data.data || []);
    } catch (error) {
      console.error('Error loading notifications:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleMarkAsRead = async (id) => {
    try {
      await notificationsAPI.markAsRead(id);
      setNotifications(prev => prev.map(n => n.id === id ? { ...n, is_read: true } : n));
      setUnreadCount(prev => Math.max(0, prev - 1));
    } catch (error) {
      toast.error('Failed to mark as read');
    }
  };

  const handleMarkAllAsRead = async () => {
    try {
      await notificationsAPI.markAllAsRead();
      setNotifications(prev => prev.map(n => ({ ...n, is_read: true })));
      setUnreadCount(0);
      toast.success('All notifications marked as read');
    } catch (error) {
      toast.error('Failed to mark all as read');
    }
  };

  const handleDelete = async (id) => {
    try {
      await notificationsAPI.delete(id);
      setNotifications(prev => prev.filter(n => n.id !== id));
    } catch (error) {
      toast.error('Failed to delete notification');
    }
  };

  const getIcon = (type) => {
    switch (type) {
      case 'event': return <Calendar size={20} />;
      case 'badge': return <Award size={20} />;
      case 'chat': return <MessageCircle size={20} />;
      default: return <Bell size={20} />;
    }
  };

  return (
    <div className="notifications-page">
      <div className="container py-4">
        <div className="page-header">
          <div>
            <h1 className="page-title">Notifications</h1>
            <p className="page-subtitle">Stay updated with your activities</p>
          </div>
          <button className="btn btn-outline-primary" onClick={handleMarkAllAsRead}>
            <Check size={16} /> Mark all as read
          </button>
        </div>

        <div className="filter-tabs">
          <button className={`tab ${filter === 'all' ? 'active' : ''}`} onClick={() => setFilter('all')}>All</button>
          <button className={`tab ${filter === 'unread' ? 'active' : ''}`} onClick={() => setFilter('unread')}>Unread</button>
        </div>

        {loading ? (
          <div className="loading-state"><div className="spinner"></div></div>
        ) : notifications.length > 0 ? (
          <div className="notifications-list">
            {notifications.map(notif => (
              <div key={notif.id} className={`notification-item ${notif.is_read ? '' : 'unread'}`}>
                <div className={`notif-icon ${notif.type}`}>{getIcon(notif.type)}</div>
                <div className="notif-content">
                  <h4>{notif.title}</h4>
                  <p>{notif.message}</p>
                  <span className="notif-time">{format(new Date(notif.created_at), 'MMM d, h:mm a')}</span>
                </div>
                <div className="notif-actions">
                  {!notif.is_read && (
                    <button className="btn-icon" onClick={() => handleMarkAsRead(notif.id)} title="Mark as read">
                      <Check size={18} />
                    </button>
                  )}
                  <button className="btn-icon" onClick={() => handleDelete(notif.id)} title="Delete">
                    <Trash2 size={18} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="empty-state">
            <Bell size={48} />
            <h3>No notifications</h3>
            <p>You're all caught up!</p>
          </div>
        )}
      </div>
      <style>{`
        .notifications-page { min-height: calc(100vh - 70px); }
        .page-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 24px; }
        .filter-tabs { display: flex; gap: 8px; margin-bottom: 24px; }
        .tab { padding: 10px 24px; background: var(--card-bg); border: 1px solid var(--border-color); border-radius: var(--radius-md); color: var(--text-secondary); cursor: pointer; font-weight: 500; }
        .tab:hover { border-color: var(--border-light); }
        .tab.active { background: var(--accent-primary); border-color: var(--accent-primary); color: white; }
        .notifications-list { display: flex; flex-direction: column; gap: 12px; }
        .notification-item { display: flex; align-items: flex-start; gap: 16px; padding: 20px; background: var(--card-bg); border: 1px solid var(--border-color); border-radius: var(--radius-lg); transition: all var(--transition-fast); }
        .notification-item.unread { background: var(--bg-tertiary); border-left: 3px solid var(--accent-primary); }
        .notif-icon { width: 44px; height: 44px; border-radius: 50%; display: flex; align-items: center; justify-content: center; background: var(--bg-tertiary); color: var(--text-secondary); }
        .notif-icon.event { background: rgba(0, 217, 255, 0.15); color: var(--accent-primary); }
        .notif-icon.badge { background: rgba(124, 58, 237, 0.15); color: #7c3aed; }
        .notif-content { flex: 1; }
        .notif-content h4 { font-size: 1rem; margin-bottom: 4px; color: var(--text-primary); }
        .notif-content p { color: var(--text-secondary); font-size: 0.9rem; margin-bottom: 8px; }
        .notif-time { color: var(--text-muted); font-size: 0.8rem; }
        .notif-actions { display: flex; gap: 8px; }
        .btn-icon { width: 36px; height: 36px; display: flex; align-items: center; justify-content: center; background: transparent; border: 1px solid var(--border-color); border-radius: var(--radius-sm); color: var(--text-muted); cursor: pointer; transition: all var(--transition-fast); }
        .btn-icon:hover { background: var(--card-hover); color: var(--text-primary); }
        .empty-state { text-align: center; padding: 80px 20px; }
        .empty-state svg { color: var(--text-muted); margin-bottom: 16px; opacity: 0.5; }
        .loading-state { display: flex; justify-content: center; padding: 60px; }
        @media (max-width: 576px) { .page-header { flex-direction: column; gap: 16px; align-items: flex-start; } }
      `}</style>
    </div>
  );
};

export default Notifications;

