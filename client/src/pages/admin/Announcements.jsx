import { useState, useEffect } from 'react';
import { announcementsAPI, eventsAPI } from '../../services/api';
import { Plus, Edit, Trash2, Send, Bell } from 'lucide-react';
import { format } from 'date-fns';
import toast from 'react-hot-toast';

const Announcements = () => {
  const [announcements, setAnnouncements] = useState([]);
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [formData, setFormData] = useState({ title: '', message: '', event_id: '', priority: 'normal', is_global: false });
  const [editId, setEditId] = useState(null);

  useEffect(() => { loadData(); }, []);

  const loadData = async () => {
    try {
      const [annRes, evtRes] = await Promise.all([announcementsAPI.getAll(), eventsAPI.getAll({ limit: 100 })]);
      setAnnouncements(annRes.data.data || []);
      setEvents(evtRes.data.data || []);
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const data = { ...formData };
      if (!data.event_id) delete data.event_id;
      if (editId) {
        await announcementsAPI.update(editId, data);
        toast.success('Announcement updated');
      } else {
        await announcementsAPI.create(data);
        toast.success('Announcement created');
      }
      setShowModal(false);
      setFormData({ title: '', message: '', event_id: '', priority: 'normal', is_global: false });
      setEditId(null);
      loadData();
    } catch (error) {
      toast.error('Failed to save announcement');
    }
  };

  const handleEdit = (ann) => {
    setFormData({ title: ann.title, message: ann.message, event_id: ann.event_id || '', priority: ann.priority, is_global: ann.is_global });
    setEditId(ann.id);
    setShowModal(true);
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this announcement?')) return;
    try {
      await announcementsAPI.delete(id);
      toast.success('Announcement deleted');
      loadData();
    } catch (error) {
      toast.error('Failed to delete');
    }
  };

  const getPriorityBadge = (p) => {
    const colors = { low: '#6b7280', normal: '#3b82f6', high: '#f59e0b', urgent: '#ef4444' };
    return <span className="priority-badge" style={{ background: `${colors[p]}20`, color: colors[p] }}>{p}</span>;
  };

  return (
    <div className="announcements-page">
      <div className="container py-4">
        <div className="page-header">
          <div>
            <h1 className="page-title">Announcements</h1>
            <p className="page-subtitle">Create and manage announcements</p>
          </div>
          <button className="btn btn-primary" onClick={() => { setEditId(null); setFormData({ title: '', message: '', event_id: '', priority: 'normal', is_global: false }); setShowModal(true); }}>
            <Plus size={18} /> New Announcement
          </button>
        </div>

        {loading ? (
          <div className="loading-state"><div className="spinner"></div></div>
        ) : announcements.length > 0 ? (
          <div className="announcements-list">
            {announcements.map(ann => (
              <div key={ann.id} className="announcement-card">
                <div className="ann-header">
                  <h3>{ann.title}</h3>
                  <div className="ann-badges">
                    {getPriorityBadge(ann.priority)}
                    {ann.is_global && <span className="global-badge">Global</span>}
                  </div>
                </div>
                <p className="ann-message">{ann.message}</p>
                <div className="ann-footer">
                  <span className="ann-meta">
                    {ann.event_title ? `Event: ${ann.event_title}` : 'General'} • {format(new Date(ann.created_at), 'MMM d, yyyy h:mm a')}
                  </span>
                  <div className="ann-actions">
                    <button className="btn-icon" onClick={() => handleEdit(ann)}><Edit size={16} /></button>
                    <button className="btn-icon" onClick={() => handleDelete(ann.id)}><Trash2 size={16} /></button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="empty-state">
            <Bell size={48} />
            <h3>No announcements yet</h3>
            <p>Create your first announcement</p>
          </div>
        )}
      </div>

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <h3>{editId ? 'Edit Announcement' : 'New Announcement'}</h3>
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label className="form-label">Title *</label>
                <input type="text" className="form-control" value={formData.title} onChange={(e) => setFormData({ ...formData, title: e.target.value })} required />
              </div>
              <div className="form-group">
                <label className="form-label">Message *</label>
                <textarea className="form-control" rows={4} value={formData.message} onChange={(e) => setFormData({ ...formData, message: e.target.value })} required />
              </div>
              <div className="form-group">
                <label className="form-label">Event (optional)</label>
                <select className="form-select" value={formData.event_id} onChange={(e) => setFormData({ ...formData, event_id: e.target.value })}>
                  <option value="">General announcement</option>
                  {events.map(e => <option key={e.id} value={e.id}>{e.title}</option>)}
                </select>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Priority</label>
                  <select className="form-select" value={formData.priority} onChange={(e) => setFormData({ ...formData, priority: e.target.value })}>
                    <option value="low">Low</option>
                    <option value="normal">Normal</option>
                    <option value="high">High</option>
                    <option value="urgent">Urgent</option>
                  </select>
                </div>
                <label className="checkbox-label">
                  <input type="checkbox" checked={formData.is_global} onChange={(e) => setFormData({ ...formData, is_global: e.target.checked })} /> Global announcement
                </label>
              </div>
              <div className="modal-actions">
                <button type="button" className="btn btn-ghost" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary"><Send size={16} /> {editId ? 'Update' : 'Send'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      <style>{`
        .announcements-page { min-height: calc(100vh - 70px); }
        .page-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 24px; }
        .announcements-list { display: flex; flex-direction: column; gap: 16px; }
        .announcement-card { background: var(--card-bg); border: 1px solid var(--border-color); border-radius: var(--radius-lg); padding: 24px; }
        .ann-header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 12px; }
        .ann-header h3 { font-size: 1.1rem; }
        .ann-badges { display: flex; gap: 8px; }
        .priority-badge { padding: 4px 10px; border-radius: 20px; font-size: 0.75rem; font-weight: 500; text-transform: capitalize; }
        .global-badge { padding: 4px 10px; border-radius: 20px; font-size: 0.75rem; font-weight: 500; background: rgba(124, 58, 237, 0.2); color: #7c3aed; }
        .ann-message { color: var(--text-secondary); line-height: 1.6; margin-bottom: 16px; }
        .ann-footer { display: flex; justify-content: space-between; align-items: center; }
        .ann-meta { color: var(--text-muted); font-size: 0.85rem; }
        .ann-actions { display: flex; gap: 4px; }
        .btn-icon { width: 32px; height: 32px; display: flex; align-items: center; justify-content: center; background: var(--bg-tertiary); border: none; border-radius: var(--radius-sm); color: var(--text-secondary); cursor: pointer; }
        .btn-icon:hover { background: var(--card-hover); color: var(--text-primary); }
        .modal-overlay { position: fixed; inset: 0; background: rgba(0,0,0,0.7); display: flex; align-items: center; justify-content: center; z-index: 1000; padding: 20px; }
        .modal-content { background: var(--card-bg); border: 1px solid var(--border-color); border-radius: var(--radius-xl); padding: 24px; width: 100%; max-width: 500px; }
        .modal-content h3 { margin-bottom: 20px; }
        .form-group { margin-bottom: 16px; }
        .form-row { display: flex; gap: 16px; align-items: center; margin-bottom: 20px; }
        .checkbox-label { display: flex; align-items: center; gap: 8px; cursor: pointer; }
        .modal-actions { display: flex; justify-content: flex-end; gap: 12px; }
        .empty-state { text-align: center; padding: 60px 20px; }
        .empty-state svg { color: var(--text-muted); margin-bottom: 16px; opacity: 0.5; }
        .loading-state { display: flex; justify-content: center; padding: 60px; }
      `}</style>
    </div>
  );
};

export default Announcements;

