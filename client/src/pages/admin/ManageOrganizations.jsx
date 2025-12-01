import { useState, useEffect } from 'react';
import { organizationsAPI } from '../../services/api';
import { Search, Plus, Edit, Trash2, Users, Calendar } from 'lucide-react';
import toast from 'react-hot-toast';

const ManageOrganizations = () => {
  const [organizations, setOrganizations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => { loadOrganizations(); }, [search]);

  const loadOrganizations = async () => {
    setLoading(true);
    try {
      const response = await organizationsAPI.getAll({ search });
      setOrganizations(response.data.data || []);
    } catch (error) {
      console.error('Error loading organizations:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('Are you sure you want to delete this organization?')) return;
    try {
      await organizationsAPI.delete(id);
      toast.success('Organization deleted');
      loadOrganizations();
    } catch (error) {
      toast.error('Failed to delete organization');
    }
  };

  return (
    <div className="manage-orgs-page">
      <div className="container py-4">
        <div className="page-header">
          <div>
            <h1 className="page-title">Manage Organizations</h1>
            <p className="page-subtitle">View and manage campus organizations</p>
          </div>
          <button className="btn btn-primary"><Plus size={18} /> Add Organization</button>
        </div>

        <div className="filters-section">
          <div className="search-box">
            <Search size={20} />
            <input type="text" placeholder="Search organizations..." value={search} onChange={(e) => setSearch(e.target.value)} className="form-control" />
          </div>
        </div>

        {loading ? (
          <div className="loading-state"><div className="spinner"></div></div>
        ) : organizations.length > 0 ? (
          <div className="orgs-grid">
            {organizations.map(org => (
              <div key={org.id} className="org-card">
                <div className="org-logo">
                  {org.logo ? <img src={org.logo} alt={org.name} /> : <span>{org.name?.charAt(0)}</span>}
                </div>
                <div className="org-info">
                  <h3>{org.name}</h3>
                  <p>{org.description || 'No description'}</p>
                  <div className="org-stats">
                    <span><Calendar size={14} /> {org.event_count || 0} events</span>
                    <span><Users size={14} /> {org.member_count || 0} members</span>
                  </div>
                </div>
                <div className="org-actions">
                  <button className="btn-icon" title="Edit"><Edit size={16} /></button>
                  <button className="btn-icon" onClick={() => handleDelete(org.id)} title="Delete"><Trash2 size={16} /></button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="empty-state">
            <h3>No organizations found</h3>
            <p>Create your first organization to get started.</p>
          </div>
        )}
      </div>
      <style>{`
        .manage-orgs-page { min-height: calc(100vh - 70px); }
        .page-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 24px; }
        .filters-section { margin-bottom: 24px; }
        .search-box { max-width: 400px; position: relative; display: flex; align-items: center; }
        .search-box svg { position: absolute; left: 16px; color: var(--text-muted); }
        .search-box input { padding-left: 48px; }
        .orgs-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(350px, 1fr)); gap: 24px; }
        .org-card { display: flex; gap: 16px; padding: 24px; background: var(--card-bg); border: 1px solid var(--border-color); border-radius: var(--radius-lg); transition: all var(--transition-fast); }
        .org-card:hover { border-color: var(--border-light); }
        .org-logo { width: 64px; height: 64px; border-radius: var(--radius-md); background: var(--accent-gradient); display: flex; align-items: center; justify-content: center; font-size: 1.5rem; font-weight: 700; color: white; overflow: hidden; flex-shrink: 0; }
        .org-logo img { width: 100%; height: 100%; object-fit: cover; }
        .org-info { flex: 1; min-width: 0; }
        .org-info h3 { font-size: 1.1rem; margin-bottom: 4px; }
        .org-info p { color: var(--text-secondary); font-size: 0.9rem; margin-bottom: 12px; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
        .org-stats { display: flex; gap: 16px; color: var(--text-muted); font-size: 0.85rem; }
        .org-stats span { display: flex; align-items: center; gap: 4px; }
        .org-actions { display: flex; flex-direction: column; gap: 4px; }
        .btn-icon { width: 32px; height: 32px; display: flex; align-items: center; justify-content: center; background: var(--bg-tertiary); border: none; border-radius: var(--radius-sm); color: var(--text-secondary); cursor: pointer; }
        .btn-icon:hover { background: var(--card-hover); color: var(--text-primary); }
        .empty-state { text-align: center; padding: 60px 20px; }
        .loading-state { display: flex; justify-content: center; padding: 60px; }
      `}</style>
    </div>
  );
};

export default ManageOrganizations;

