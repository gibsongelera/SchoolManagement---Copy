import { useState, useEffect } from 'react';
import { usersAPI } from '../../services/api';
import { Search, Edit, Trash2, UserPlus, CheckCircle, XCircle } from 'lucide-react';
import { format } from 'date-fns';
import toast from 'react-hot-toast';

const ManageUsers = () => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [role, setRole] = useState('');
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1 });

  useEffect(() => { loadUsers(); }, [search, role, pagination.page]);

  const loadUsers = async () => {
    setLoading(true);
    try {
      const params = { page: pagination.page, limit: 20, search, role: role || undefined };
      const response = await usersAPI.getAll(params);
      setUsers(response.data.data || []);
      setPagination(p => ({ ...p, totalPages: response.data.pagination?.total_pages || 1 }));
    } catch (error) {
      console.error('Error loading users:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleToggleStatus = async (id, isActive) => {
    try {
      await usersAPI.update(id, { is_active: !isActive });
      toast.success(isActive ? 'User deactivated' : 'User activated');
      loadUsers();
    } catch (error) {
      toast.error('Failed to update user');
    }
  };

  const getRoleBadge = (r) => {
    const colors = { super_admin: '#ef4444', org_admin: '#7c3aed', faculty: '#10b981', student: '#3b82f6' };
    return <span className="role-badge" style={{ background: `${colors[r]}20`, color: colors[r] }}>{r.replace('_', ' ')}</span>;
  };

  return (
    <div className="manage-users-page">
      <div className="container py-4">
        <div className="page-header">
          <div>
            <h1 className="page-title">Manage Users</h1>
            <p className="page-subtitle">View and manage user accounts</p>
          </div>
        </div>

        <div className="filters-section">
          <div className="search-box">
            <Search size={20} />
            <input type="text" placeholder="Search users..." value={search} onChange={(e) => setSearch(e.target.value)} className="form-control" />
          </div>
          <select className="form-select" value={role} onChange={(e) => setRole(e.target.value)}>
            <option value="">All Roles</option>
            <option value="super_admin">Super Admin</option>
            <option value="org_admin">Org Admin</option>
            <option value="faculty">Faculty</option>
            <option value="student">Student</option>
          </select>
        </div>

        {loading ? (
          <div className="loading-state"><div className="spinner"></div></div>
        ) : (
          <>
            <div className="table-container">
              <table className="table">
                <thead>
                  <tr>
                    <th>User</th>
                    <th>Student ID</th>
                    <th>Role</th>
                    <th>Points</th>
                    <th>Status</th>
                    <th>Joined</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map(user => (
                    <tr key={user.id}>
                      <td>
                        <div className="user-cell">
                          <div className="avatar">{user.avatar ? <img src={user.avatar} alt="" /> : user.name?.charAt(0)}</div>
                          <div>
                            <strong>{user.name}</strong>
                            <span>{user.email}</span>
                          </div>
                        </div>
                      </td>
                      <td>{user.student_id || '-'}</td>
                      <td>{getRoleBadge(user.role)}</td>
                      <td>{user.points}</td>
                      <td>
                        {user.is_active ? (
                          <span className="status-badge active"><CheckCircle size={14} /> Active</span>
                        ) : (
                          <span className="status-badge inactive"><XCircle size={14} /> Inactive</span>
                        )}
                      </td>
                      <td>{format(new Date(user.created_at), 'MMM d, yyyy')}</td>
                      <td>
                        <div className="actions">
                          <button className="btn-icon" onClick={() => handleToggleStatus(user.id, user.is_active)} title={user.is_active ? 'Deactivate' : 'Activate'}>
                            {user.is_active ? <XCircle size={16} /> : <CheckCircle size={16} />}
                          </button>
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
        )}
      </div>
      <style>{`
        .manage-users-page { min-height: calc(100vh - 70px); }
        .filters-section { display: flex; gap: 16px; margin-bottom: 24px; }
        .search-box { flex: 1; position: relative; display: flex; align-items: center; }
        .search-box svg { position: absolute; left: 16px; color: var(--text-muted); }
        .search-box input { padding-left: 48px; }
        .filters-section .form-select { width: 180px; }
        .table-container { background: var(--card-bg); border: 1px solid var(--border-color); border-radius: var(--radius-lg); overflow: hidden; }
        .user-cell { display: flex; align-items: center; gap: 12px; }
        .avatar { width: 40px; height: 40px; border-radius: 50%; background: var(--accent-gradient); display: flex; align-items: center; justify-content: center; color: white; font-weight: 600; overflow: hidden; }
        .avatar img { width: 100%; height: 100%; object-fit: cover; }
        .user-cell strong { display: block; color: var(--text-primary); }
        .user-cell span { font-size: 0.85rem; color: var(--text-muted); }
        .role-badge { padding: 4px 10px; border-radius: 20px; font-size: 0.75rem; font-weight: 600; text-transform: capitalize; }
        .status-badge { display: inline-flex; align-items: center; gap: 4px; padding: 4px 10px; border-radius: 20px; font-size: 0.75rem; font-weight: 500; }
        .status-badge.active { background: rgba(16, 185, 129, 0.15); color: var(--success); }
        .status-badge.inactive { background: rgba(239, 68, 68, 0.15); color: var(--danger); }
        .actions { display: flex; gap: 4px; }
        .btn-icon { width: 32px; height: 32px; display: flex; align-items: center; justify-content: center; background: var(--bg-tertiary); border: none; border-radius: var(--radius-sm); color: var(--text-secondary); cursor: pointer; }
        .btn-icon:hover { background: var(--card-hover); color: var(--text-primary); }
        .pagination { display: flex; justify-content: center; align-items: center; gap: 16px; margin-top: 24px; }
        .loading-state { display: flex; justify-content: center; padding: 60px; }
        @media (max-width: 768px) { .filters-section { flex-direction: column; } .filters-section .form-select { width: 100%; } }
      `}</style>
    </div>
  );
};

export default ManageUsers;

