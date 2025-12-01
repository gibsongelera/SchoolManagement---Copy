import { useState, useEffect, useCallback } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { eventsAPI } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { Plus, Search, Edit, Trash2, Eye, CheckCircle, XCircle, BarChart2, AlertCircle, X } from 'lucide-react';
import { format } from 'date-fns';
import toast from 'react-hot-toast';

const ManageEvents = () => {
  const { hasRole } = useAuth();
  const [searchParams] = useSearchParams();
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState(searchParams.get('status') || '');
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1 });
  
  // Modal states
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [rejectReason, setRejectReason] = useState('');
  const [processing, setProcessing] = useState(false);

  useEffect(() => { loadEvents(); }, [search, status, pagination.page]);

  const loadEvents = async () => {
    setLoading(true);
    try {
      const params = { page: pagination.page, limit: 10, search, status: status || undefined, my_events: !hasRole(['super_admin', 'org_admin']) };
      const response = await eventsAPI.getAll(params);
      setEvents(response.data.data || []);
      setPagination(p => ({ ...p, totalPages: response.data.pagination?.total_pages || 1 }));
    } catch (error) {
      console.error('Error loading events:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async (id) => {
    try {
      await eventsAPI.approve(id);
      toast.success('Event approved');
      loadEvents();
    } catch (error) {
      toast.error('Failed to approve event');
    }
  };

  const openRejectModal = useCallback((event) => {
    setSelectedEvent(event);
    setRejectReason('');
    setShowRejectModal(true);
  }, []);

  const handleReject = async () => {
    if (!rejectReason.trim()) {
      toast.error('Please enter a rejection reason');
      return;
    }
    setProcessing(true);
    try {
      await eventsAPI.reject(selectedEvent.id, rejectReason);
      toast.success('Event rejected');
      setShowRejectModal(false);
      setSelectedEvent(null);
      loadEvents();
    } catch (error) {
      toast.error('Failed to reject event');
    } finally {
      setProcessing(false);
    }
  };

  const openDeleteModal = useCallback((event) => {
    setSelectedEvent(event);
    setShowDeleteModal(true);
  }, []);

  const handleDelete = async () => {
    setProcessing(true);
    try {
      await eventsAPI.delete(selectedEvent.id);
      toast.success('Event cancelled');
      setShowDeleteModal(false);
      setSelectedEvent(null);
      loadEvents();
    } catch (error) {
      toast.error('Failed to cancel event');
    } finally {
      setProcessing(false);
    }
  };

  const getStatusBadge = (s) => {
    const badges = {
      pending: 'badge-warning', approved: 'badge-success', ongoing: 'badge-primary',
      completed: 'badge-secondary', cancelled: 'badge-danger', draft: 'badge-muted'
    };
    return <span className={`badge ${badges[s] || 'badge-secondary'}`}>{s}</span>;
  };

  return (
    <div className="manage-events-page">
      <div className="container py-4">
        <div className="page-header">
          <div>
            <h1 className="page-title">Manage Events</h1>
            <p className="page-subtitle">Create, edit, and manage your events</p>
          </div>
          <Link to="/admin/events/create" className="btn btn-primary">
            <Plus size={18} /> Create Event
          </Link>
        </div>

        <div className="filters-section">
          <div className="search-box">
            <Search size={20} />
            <input type="text" placeholder="Search events..." value={search} onChange={(e) => setSearch(e.target.value)} className="form-control" />
          </div>
          <select className="form-select" value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="">All Status</option>
            <option value="pending">Pending</option>
            <option value="approved">Approved</option>
            <option value="ongoing">Ongoing</option>
            <option value="completed">Completed</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </div>

        {loading ? (
          <div className="loading-state"><div className="spinner"></div></div>
        ) : events.length > 0 ? (
          <>
            <div className="table-container">
              <table className="table">
                <thead>
                  <tr>
                    <th>Event</th>
                    <th>Date</th>
                    <th>Registrations</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {events.map(event => (
                    <tr key={event.id}>
                      <td>
                        <div className="event-cell">
                          <strong>{event.title}</strong>
                          <span>{event.organization_name || 'No organization'}</span>
                        </div>
                      </td>
                      <td>{format(new Date(event.start_date), 'MMM d, yyyy')}</td>
                      <td>{event.registration_count || 0}{event.max_participants ? ` / ${event.max_participants}` : ''}</td>
                      <td>{getStatusBadge(event.status)}</td>
                      <td>
                        <div className="actions">
                          <Link to={`/events/${event.id}`} className="btn-icon" title="View"><Eye size={16} /></Link>
                          <Link to={`/admin/events/${event.id}/edit`} className="btn-icon" title="Edit"><Edit size={16} /></Link>
                          <Link to={`/admin/events/${event.id}/analytics`} className="btn-icon" title="Analytics"><BarChart2 size={16} /></Link>
                          {hasRole(['super_admin']) && event.status === 'pending' && (
                            <>
                              <button className="btn-icon success" onClick={() => handleApprove(event.id)} title="Approve"><CheckCircle size={16} /></button>
                              <button className="btn-icon danger" onClick={() => openRejectModal(event)} title="Reject"><XCircle size={16} /></button>
                            </>
                          )}
                          {event.status !== 'cancelled' && event.status !== 'completed' && (
                            <button className="btn-icon danger" onClick={() => openDeleteModal(event)} title="Cancel"><Trash2 size={16} /></button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {pagination.totalPages > 1 && (
              <div className="pagination">
                <button className="btn btn-outline-primary" disabled={pagination.page === 1} onClick={() => setPagination(p => ({ ...p, page: p.page - 1 }))}>Previous</button>
                <span>Page {pagination.page} of {pagination.totalPages}</span>
                <button className="btn btn-outline-primary" disabled={pagination.page === pagination.totalPages} onClick={() => setPagination(p => ({ ...p, page: p.page + 1 }))}>Next</button>
              </div>
            )}
          </>
        ) : (
          <div className="empty-state">
            <h3>No events found</h3>
            <p>Create your first event to get started.</p>
            <Link to="/admin/events/create" className="btn btn-primary">Create Event</Link>
          </div>
        )}
      </div>
      {/* Delete Confirmation Modal */}
      {showDeleteModal && selectedEvent && (
        <div className="modal-overlay" onClick={() => setShowDeleteModal(false)}>
          <div className="modal-content modal-confirm" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Cancel Event</h3>
              <button className="btn-close" onClick={() => setShowDeleteModal(false)}><X size={20} /></button>
            </div>
            <div className="modal-body">
              <div className="confirm-icon"><AlertCircle size={48} /></div>
              <p className="confirm-text">Are you sure you want to cancel <strong>{selectedEvent.title}</strong>?</p>
              <p className="confirm-subtext">All registered participants will be notified.</p>
            </div>
            <div className="modal-footer">
              <button className="btn btn-ghost" onClick={() => setShowDeleteModal(false)}>Keep Event</button>
              <button className="btn btn-danger" onClick={handleDelete} disabled={processing}>
                {processing ? 'Cancelling...' : 'Yes, Cancel Event'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Reject Modal */}
      {showRejectModal && selectedEvent && (
        <div className="modal-overlay" onClick={() => setShowRejectModal(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Reject Event</h3>
              <button className="btn-close" onClick={() => setShowRejectModal(false)}><X size={20} /></button>
            </div>
            <div className="modal-body">
              <p className="reject-event-title">Rejecting: <strong>{selectedEvent.title}</strong></p>
              <div className="form-group">
                <label className="form-label">Rejection Reason *</label>
                <textarea
                  className="form-control"
                  rows={4}
                  placeholder="Please provide a reason for rejection..."
                  value={rejectReason}
                  onChange={(e) => setRejectReason(e.target.value)}
                  required
                />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-ghost" onClick={() => setShowRejectModal(false)}>Cancel</button>
              <button className="btn btn-danger" onClick={handleReject} disabled={processing || !rejectReason.trim()}>
                {processing ? 'Rejecting...' : 'Reject Event'}
              </button>
            </div>
          </div>
        </div>
      )}

      <style>{`
        .manage-events-page { min-height: calc(100vh - 70px); }
        .page-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 24px; }
        .filters-section { display: flex; gap: 16px; margin-bottom: 24px; }
        .search-box { flex: 1; position: relative; display: flex; align-items: center; }
        .search-box svg { position: absolute; left: 16px; color: var(--text-muted); }
        .search-box input { padding-left: 48px; }
        .filters-section .form-select { width: 180px; }
        .table-container { background: var(--card-bg); border: 1px solid var(--border-color); border-radius: var(--radius-lg); overflow: hidden; }
        .event-cell strong { display: block; color: var(--text-primary); }
        .event-cell span { font-size: 0.85rem; color: var(--text-muted); }
        .badge { padding: 4px 10px; border-radius: 20px; font-size: 0.75rem; font-weight: 600; text-transform: capitalize; }
        .badge-success { background: rgba(16, 185, 129, 0.15); color: var(--success); }
        .badge-warning { background: rgba(245, 158, 11, 0.15); color: var(--warning); }
        .badge-danger { background: rgba(239, 68, 68, 0.15); color: var(--danger); }
        .badge-primary { background: rgba(0, 217, 255, 0.15); color: var(--accent-primary); }
        .badge-secondary { background: var(--bg-tertiary); color: var(--text-muted); }
        .actions { display: flex; gap: 4px; }
        .btn-icon { width: 32px; height: 32px; display: flex; align-items: center; justify-content: center; background: var(--bg-tertiary); border: none; border-radius: var(--radius-sm); color: var(--text-secondary); cursor: pointer; transition: all var(--transition-fast); text-decoration: none; }
        .btn-icon:hover { background: var(--card-hover); color: var(--text-primary); }
        .btn-icon.success:hover { background: rgba(16, 185, 129, 0.2); color: var(--success); }
        .btn-icon.danger:hover { background: rgba(239, 68, 68, 0.2); color: var(--danger); }
        .pagination { display: flex; justify-content: center; align-items: center; gap: 16px; margin-top: 24px; }
        .empty-state { text-align: center; padding: 60px 20px; }
        .loading-state { display: flex; justify-content: center; padding: 60px; }
        
        /* Modal Styles */
        .modal-overlay { position: fixed; inset: 0; background: rgba(0, 0, 0, 0.7); display: flex; align-items: center; justify-content: center; z-index: 1000; padding: 20px; }
        .modal-content { background: var(--card-bg); border: 1px solid var(--border-color); border-radius: var(--radius-xl); width: 100%; max-width: 480px; animation: slideUp 0.3s ease; }
        .modal-confirm { max-width: 400px; text-align: center; }
        .modal-header { display: flex; justify-content: space-between; align-items: center; padding: 20px 24px; border-bottom: 1px solid var(--border-color); }
        .modal-header h3 { margin: 0; }
        .btn-close { background: none; border: none; color: var(--text-muted); cursor: pointer; padding: 4px; }
        .modal-body { padding: 24px; }
        .modal-footer { display: flex; justify-content: flex-end; gap: 12px; padding: 20px 24px; border-top: 1px solid var(--border-color); }
        .confirm-icon { color: var(--warning); margin-bottom: 16px; }
        .confirm-text { font-size: 1rem; color: var(--text-primary); margin-bottom: 8px; }
        .confirm-subtext { font-size: 0.9rem; color: var(--text-muted); }
        .reject-event-title { margin-bottom: 16px; color: var(--text-secondary); }
        
        @keyframes slideUp { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
        @media (max-width: 768px) { .filters-section { flex-direction: column; } .filters-section .form-select { width: 100%; } .table { font-size: 0.85rem; } }
      `}</style>
    </div>
  );
};

export default ManageEvents;

