import { useState, useEffect, useCallback, useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { eventsAPI, categoriesAPI } from '../services/api';
import { Calendar, MapPin, Clock, Users, Search, Filter, ChevronDown, Grid, List, RefreshCw } from 'lucide-react';
import { format } from 'date-fns';
import toast from 'react-hot-toast';

const Events = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [events, setEvents] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState('grid');
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  
  // Initialize filters from URL params for better UX
  const [filters, setFilters] = useState({
    search: searchParams.get('search') || '',
    category: searchParams.get('category') || '',
    status: searchParams.get('status') || '',
    upcoming: searchParams.get('upcoming') === 'true'
  });
  
  // Debounce timer ref
  const [searchTimeout, setSearchTimeout] = useState(null);

  useEffect(() => {
    loadCategories();
  }, []);

  // Load events when filters or page changes
  useEffect(() => {
    loadEvents();
    
    // Update URL params
    const params = new URLSearchParams();
    if (filters.search) params.set('search', filters.search);
    if (filters.category) params.set('category', filters.category);
    if (filters.upcoming) params.set('upcoming', 'true');
    setSearchParams(params, { replace: true });
  }, [filters.category, filters.upcoming, pagination.page]);
  
  // Debounced search
  useEffect(() => {
    if (searchTimeout) clearTimeout(searchTimeout);
    
    const timeout = setTimeout(() => {
      loadEvents();
    }, 300); // 300ms debounce
    
    setSearchTimeout(timeout);
    
    return () => clearTimeout(timeout);
  }, [filters.search]);

  const loadCategories = async () => {
    try {
      const response = await categoriesAPI.getAll();
      setCategories(response.data.data || []);
    } catch (error) {
      console.error('Error loading categories:', error);
      toast.error('Failed to load categories');
    }
  };

  const loadEvents = useCallback(async () => {
    setLoading(true);
    try {
      const params = {
        page: pagination.page,
        limit: 12,
        ...filters
      };
      
      // Remove empty values
      Object.keys(params).forEach(key => {
        if (params[key] === '' || params[key] === false) {
          delete params[key];
        }
      });

      const response = await eventsAPI.getAll(params);
      setEvents(response.data.data || []);
      setPagination(prev => ({
        ...prev,
        page: response.data.pagination?.page || 1,
        totalPages: response.data.pagination?.total_pages || 1,
        total: response.data.pagination?.total || 0
      }));
    } catch (error) {
      console.error('Error loading events:', error);
      toast.error('Failed to load events');
      setEvents([]);
    } finally {
      setLoading(false);
    }
  }, [filters, pagination.page]);

  const handleSearch = (e) => {
    e.preventDefault();
    // Reset to page 1 when searching
    setPagination(prev => ({ ...prev, page: 1 }));
  };
  
  const handleFilterChange = (key, value) => {
    setFilters(prev => ({ ...prev, [key]: value }));
    // Reset to page 1 when filters change
    setPagination(prev => ({ ...prev, page: 1 }));
  };
  
  const handleClearFilters = () => {
    setFilters({ search: '', category: '', status: '', upcoming: false });
    setPagination(prev => ({ ...prev, page: 1 }));
  };
  
  const hasActiveFilters = useMemo(() => {
    return filters.search || filters.category || filters.upcoming;
  }, [filters]);

  const getStatusBadge = (status) => {
    const badges = {
      approved: { class: 'badge-success', label: 'Upcoming' },
      ongoing: { class: 'badge-primary', label: 'Ongoing' },
      completed: { class: 'badge-secondary', label: 'Completed' },
      cancelled: { class: 'badge-danger', label: 'Cancelled' }
    };
    return badges[status] || { class: 'badge-secondary', label: status };
  };

  return (
    <div className="events-page">
      <div className="container py-4">
        {/* Header */}
        <div className="page-header">
          <div>
            <h1 className="page-title">Explore Events</h1>
            <p className="page-subtitle">Discover and join campus events happening near you</p>
          </div>
        </div>

        {/* Filters */}
        <div className="filters-section">
          <form onSubmit={handleSearch} className="search-form">
            <div className="search-input-wrapper">
              <Search size={20} />
              <input
                type="text"
                placeholder="Search events..."
                value={filters.search}
                onChange={(e) => handleFilterChange('search', e.target.value)}
                className="form-control"
                aria-label="Search events"
              />
              {filters.search && (
                <button 
                  type="button" 
                  className="clear-search"
                  onClick={() => handleFilterChange('search', '')}
                  aria-label="Clear search"
                >
                  ×
                </button>
              )}
            </div>
            <button type="submit" className="btn btn-primary" aria-label="Search">
              <Search size={18} />
              <span className="btn-text">Search</span>
            </button>
          </form>

          <div className="filters-row">
            <div className="filter-group">
              <select
                className="form-select"
                value={filters.category}
                onChange={(e) => handleFilterChange('category', e.target.value)}
                aria-label="Filter by category"
              >
                <option value="">All Categories</option>
                {categories.map(cat => (
                  <option key={cat.id} value={cat.id}>{cat.name}</option>
                ))}
              </select>
            </div>

            <div className="filter-group">
              <label className="filter-checkbox">
                <input
                  type="checkbox"
                  checked={filters.upcoming}
                  onChange={(e) => handleFilterChange('upcoming', e.target.checked)}
                  aria-label="Show upcoming events only"
                />
                <span>Upcoming only</span>
              </label>
            </div>
            
            {hasActiveFilters && (
              <button 
                className="btn btn-ghost clear-filters"
                onClick={handleClearFilters}
                aria-label="Clear all filters"
              >
                <RefreshCw size={16} />
                Clear filters
              </button>
            )}

            <div className="view-toggle">
              <button
                className={`toggle-btn ${viewMode === 'grid' ? 'active' : ''}`}
                onClick={() => setViewMode('grid')}
                aria-label="Grid view"
                title="Grid view"
              >
                <Grid size={18} />
              </button>
              <button
                className={`toggle-btn ${viewMode === 'list' ? 'active' : ''}`}
                onClick={() => setViewMode('list')}
                aria-label="List view"
                title="List view"
              >
                <List size={18} />
              </button>
            </div>
          </div>
          
          {/* Results count */}
          {!loading && (
            <div className="results-info">
              <span>{pagination.total} event{pagination.total !== 1 ? 's' : ''} found</span>
            </div>
          )}
        </div>

        {/* Events */}
        {loading ? (
          <div className="loading-state">
            <div className="spinner"></div>
            <p>Loading events...</p>
          </div>
        ) : events.length > 0 ? (
          <>
            <div className={`events-${viewMode}`}>
              {events.map((event, index) => (
                <Link
                  key={event.id}
                  to={`/events/${event.id}`}
                  className={`event-card ${viewMode}`}
                  style={{ animationDelay: `${index * 0.05}s` }}
                >
                  <div className="event-image">
                    {event.image ? (
                      <img src={event.image} alt={event.title} />
                    ) : (
                      <div className="event-placeholder">
                        <Calendar size={32} />
                      </div>
                    )}
                    {event.category_name && (
                      <span 
                        className="event-category"
                        style={{ background: event.category_color || '#3498db' }}
                      >
                        {event.category_name}
                      </span>
                    )}
                    <span className={`event-status ${getStatusBadge(event.status).class}`}>
                      {getStatusBadge(event.status).label}
                    </span>
                  </div>
                  
                  <div className="event-content">
                    <h3 className="event-title">{event.title}</h3>
                    
                    {event.organization_name && (
                      <p className="event-org">by {event.organization_name}</p>
                    )}
                    
                    <div className="event-details">
                      <span className="detail-item">
                        <Clock size={14} />
                        {format(new Date(event.start_date), 'MMM d, yyyy • h:mm a')}
                      </span>
                      <span className="detail-item">
                        <MapPin size={14} />
                        {event.location}
                      </span>
                    </div>
                    
                    <div className="event-footer">
                      <span className="registrations">
                        <Users size={14} />
                        {event.registration_count || 0}
                        {event.max_participants && ` / ${event.max_participants}`}
                      </span>
                      <span className="points-badge">
                        +{event.points_reward || 10} pts
                      </span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>

            {/* Pagination */}
            {pagination.totalPages > 1 && (
              <div className="pagination-wrapper">
                <button
                  className="btn btn-outline-primary"
                  disabled={pagination.page === 1}
                  onClick={() => setPagination(prev => ({ ...prev, page: prev.page - 1 }))}
                >
                  Previous
                </button>
                <span className="page-info">
                  Page {pagination.page} of {pagination.totalPages}
                </span>
                <button
                  className="btn btn-outline-primary"
                  disabled={pagination.page === pagination.totalPages}
                  onClick={() => setPagination(prev => ({ ...prev, page: prev.page + 1 }))}
                >
                  Next
                </button>
              </div>
            )}
          </>
        ) : (
          <div className="empty-state">
            <Calendar size={64} className="empty-icon" />
            <h3>No events found</h3>
            <p>Try adjusting your filters or check back later for new events.</p>
          </div>
        )}
      </div>

      <style>{`
        .events-page {
          min-height: calc(100vh - 70px);
        }
        
        .page-header {
          margin-bottom: 32px;
        }
        
        .page-title {
          font-size: 2.25rem;
          font-weight: 700;
          margin-bottom: 8px;
        }
        
        .page-subtitle {
          color: var(--text-secondary);
        }
        
        .filters-section {
          margin-bottom: 32px;
        }
        
        .search-form {
          display: flex;
          gap: 12px;
          margin-bottom: 16px;
        }
        
        .search-input-wrapper {
          flex: 1;
          position: relative;
          display: flex;
          align-items: center;
        }
        
        .search-input-wrapper svg {
          position: absolute;
          left: 16px;
          color: var(--text-muted);
        }
        
        .search-input-wrapper .form-control {
          padding-left: 48px;
          padding-right: 40px;
        }
        
        .clear-search {
          position: absolute;
          right: 12px;
          background: none;
          border: none;
          color: var(--text-muted);
          font-size: 1.25rem;
          cursor: pointer;
          padding: 4px;
          line-height: 1;
          transition: color var(--transition-fast);
        }
        
        .clear-search:hover {
          color: var(--text-primary);
        }
        
        .btn-text {
          display: none;
        }
        
        @media (min-width: 576px) {
          .btn-text {
            display: inline;
          }
        }
        
        .clear-filters {
          display: flex;
          align-items: center;
          gap: 6px;
          font-size: 0.85rem;
          color: var(--text-muted);
        }
        
        .clear-filters:hover {
          color: var(--accent-primary);
        }
        
        .results-info {
          margin-top: 12px;
          font-size: 0.9rem;
          color: var(--text-muted);
        }
        
        .filters-row {
          display: flex;
          gap: 16px;
          align-items: center;
          flex-wrap: wrap;
        }
        
        .filter-group {
          min-width: 180px;
        }
        
        .filter-checkbox {
          display: flex;
          align-items: center;
          gap: 8px;
          cursor: pointer;
          color: var(--text-secondary);
        }
        
        .filter-checkbox input {
          width: 18px;
          height: 18px;
          accent-color: var(--accent-primary);
        }
        
        .view-toggle {
          display: flex;
          gap: 4px;
          margin-left: auto;
          background: var(--bg-tertiary);
          padding: 4px;
          border-radius: var(--radius-md);
        }
        
        .toggle-btn {
          padding: 8px 12px;
          border: none;
          background: transparent;
          color: var(--text-muted);
          border-radius: var(--radius-sm);
          cursor: pointer;
          transition: all var(--transition-fast);
        }
        
        .toggle-btn:hover {
          color: var(--text-primary);
        }
        
        .toggle-btn.active {
          background: var(--card-bg);
          color: var(--accent-primary);
        }
        
        .events-grid {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 24px;
        }
        
        .events-list {
          display: flex;
          flex-direction: column;
          gap: 16px;
        }
        
        .event-card {
          background: var(--card-bg);
          border: 1px solid var(--border-color);
          border-radius: var(--radius-lg);
          overflow: hidden;
          text-decoration: none;
          transition: all var(--transition-normal);
          animation: fadeIn 0.3s ease;
        }
        
        .event-card:hover {
          border-color: var(--accent-primary);
          transform: translateY(-4px);
          box-shadow: var(--shadow-md);
        }
        
        .event-card.list {
          display: grid;
          grid-template-columns: 280px 1fr;
        }
        
        .event-image {
          position: relative;
          height: 180px;
          background: var(--bg-tertiary);
        }
        
        .event-card.list .event-image {
          height: 100%;
          min-height: 150px;
        }
        
        .event-image img {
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
        
        .event-category {
          position: absolute;
          top: 12px;
          left: 12px;
          padding: 4px 12px;
          border-radius: 20px;
          font-size: 0.75rem;
          font-weight: 500;
          color: white;
        }
        
        .event-status {
          position: absolute;
          top: 12px;
          right: 12px;
          padding: 4px 10px;
          border-radius: 20px;
          font-size: 0.7rem;
          font-weight: 600;
          text-transform: uppercase;
        }
        
        .badge-success {
          background: rgba(16, 185, 129, 0.2);
          color: var(--success);
        }
        
        .badge-primary {
          background: rgba(0, 217, 255, 0.2);
          color: var(--accent-primary);
        }
        
        .badge-secondary {
          background: var(--bg-tertiary);
          color: var(--text-muted);
        }
        
        .badge-danger {
          background: rgba(239, 68, 68, 0.2);
          color: var(--danger);
        }
        
        .event-content {
          padding: 20px;
        }
        
        .event-title {
          font-size: 1.1rem;
          font-weight: 600;
          color: var(--text-primary);
          margin-bottom: 4px;
          display: -webkit-box;
          -webkit-line-clamp: 2;
          -webkit-box-orient: vertical;
          overflow: hidden;
        }
        
        .event-org {
          color: var(--text-muted);
          font-size: 0.85rem;
          margin-bottom: 12px;
        }
        
        .event-details {
          display: flex;
          flex-direction: column;
          gap: 8px;
          margin-bottom: 16px;
        }
        
        .detail-item {
          display: flex;
          align-items: center;
          gap: 8px;
          color: var(--text-secondary);
          font-size: 0.85rem;
        }
        
        .event-footer {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding-top: 16px;
          border-top: 1px solid var(--border-color);
        }
        
        .registrations {
          display: flex;
          align-items: center;
          gap: 6px;
          color: var(--text-muted);
          font-size: 0.85rem;
        }
        
        .points-badge {
          background: rgba(0, 217, 255, 0.1);
          color: var(--accent-primary);
          padding: 4px 10px;
          border-radius: 20px;
          font-size: 0.8rem;
          font-weight: 600;
        }
        
        .loading-state {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          padding: 80px 20px;
          color: var(--text-muted);
        }
        
        .empty-state {
          text-align: center;
          padding: 80px 20px;
        }
        
        .empty-icon {
          color: var(--text-muted);
          margin-bottom: 16px;
        }
        
        .empty-state h3 {
          margin-bottom: 8px;
        }
        
        .empty-state p {
          color: var(--text-secondary);
        }
        
        .pagination-wrapper {
          display: flex;
          justify-content: center;
          align-items: center;
          gap: 16px;
          margin-top: 40px;
        }
        
        .page-info {
          color: var(--text-secondary);
        }
        
        @media (max-width: 992px) {
          .events-grid {
            grid-template-columns: repeat(2, 1fr);
          }
          
          .event-card.list {
            grid-template-columns: 200px 1fr;
          }
        }
        
        @media (max-width: 768px) {
          .search-form {
            flex-direction: column;
          }
          
          .filters-row {
            flex-direction: column;
            align-items: stretch;
          }
          
          .filter-group {
            width: 100%;
          }
          
          .view-toggle {
            margin-left: 0;
          }
          
          .events-grid {
            grid-template-columns: 1fr;
          }
          
          .event-card.list {
            grid-template-columns: 1fr;
          }
          
          .event-card.list .event-image {
            height: 180px;
          }
        }
        
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(10px); }
          to { opacity: 1; transform: translateY(0); }
        }
      `}</style>
    </div>
  );
};

export default Events;

