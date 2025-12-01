import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { eventsAPI } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { Plus, Search, Edit, Trash2, Eye, CheckCircle, XCircle, BarChart2 } from 'lucide-react';
import { format } from 'date-fns';
import toast from 'react-hot-toast';

const ManageEvents = () => {
  const { hasRole } = useAuth();
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1 });

  useEffect(() => { loadEvents(); }, [search, status, pagination.page]);

  const loadEvents = async () => {
    setLoading(true);
    try {
      const params = {
        page: pagination.page,
        limit: 10
      };

      if (search.trim()) {
        params.search = search.trim();
      }

      if (status) {
        params.status = status;
      }

      if (!hasRole(['super_admin', 'org_admin'])) {
        params.my_events = true;
      }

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

  const handleReject = async (id) => {
    const reason = prompt('Enter rejection reason:');
    if (!reason) return;
    try {
      await eventsAPI.reject(id, reason);
      toast.success('Event rejected');
      loadEvents();
    } catch (error) {
      toast.error('Failed to reject event');
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('Are you sure you want to cancel this event?')) return;
    try {
      await eventsAPI.delete(id);
      toast.success('Event cancelled');
      loadEvents();
    } catch (error) {
      toast.error('Failed to cancel event');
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
                              <button className="btn-icon danger" onClick={() => handleReject(event.id)} title="Reject"><XCircle size={16} /></button>
                            </>
                          )}
                          {event.status !== 'cancelled' && event.status !== 'completed' && (
                            <button className="btn-icon danger" onClick={() => handleDelete(event.id)} title="Cancel"><Trash2 size={16} /></button>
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
        @media (max-width: 768px) { .filters-section { flex-direction: column; } .filters-section .form-select { width: 100%; } .table { font-size: 0.85rem; } }
      `}</style>
    </div>
  );
};

export default ManageEvents;

