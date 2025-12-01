import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { eventsAPI, categoriesAPI, organizationsAPI, uploadAPI } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { Calendar, MapPin, Users, Award, Image, ArrowLeft, Save } from 'lucide-react';
import toast from 'react-hot-toast';

const CreateEvent = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const isEdit = !!id;
  
  const [formData, setFormData] = useState({
    title: '', description: '', location: '', venue_details: '',
    start_date: '', end_date: '', registration_deadline: '',
    max_participants: '', category_id: '', organization_id: '',
    points_reward: 10, is_public: true, allow_waitlist: true, image: ''
  });
  const [categories, setCategories] = useState([]);
  const [organizations, setOrganizations] = useState([]);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    loadFormData();
    if (isEdit) loadEvent();
  }, [id]);

  const loadFormData = async () => {
    try {
      const [catRes, orgRes] = await Promise.all([categoriesAPI.getAll(), organizationsAPI.getAll()]);
      setCategories(catRes.data.data || []);
      setOrganizations(orgRes.data.data || []);
    } catch (error) {
      console.error('Error loading form data:', error);
    }
  };

  const loadEvent = async () => {
    try {
      const response = await eventsAPI.getOne(id);
      const event = response.data.data;
      setFormData({
        title: event.title, description: event.description || '', location: event.location,
        venue_details: event.venue_details || '', start_date: event.start_date?.slice(0, 16),
        end_date: event.end_date?.slice(0, 16), registration_deadline: event.registration_deadline?.slice(0, 16) || '',
        max_participants: event.max_participants || '', category_id: event.category_id || '',
        organization_id: event.organization_id || '', points_reward: event.points_reward || 10,
        is_public: event.is_public, allow_waitlist: event.allow_waitlist, image: event.image || ''
      });
    } catch (error) {
      toast.error('Failed to load event');
      navigate('/admin/events');
    }
  };

  const handleImageUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setUploading(true);
    try {
      const response = await uploadAPI.upload(file, 'event');
      setFormData({ ...formData, image: response.data.data.url });
      toast.success('Image uploaded');
    } catch (error) {
      toast.error('Upload failed');
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const data = { ...formData };
      if (!data.max_participants) delete data.max_participants;
      if (!data.registration_deadline) delete data.registration_deadline;
      
      if (isEdit) {
        await eventsAPI.update(id, data);
        toast.success('Event updated successfully');
      } else {
        await eventsAPI.create(data);
        toast.success('Event created successfully');
      }
      navigate('/admin/events');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to save event');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="create-event-page">
      <div className="container py-4">
        <button className="back-btn" onClick={() => navigate('/admin/events')}>
          <ArrowLeft size={20} /> Back to Events
        </button>
        
        <div className="page-header">
          <h1 className="page-title">{isEdit ? 'Edit Event' : 'Create New Event'}</h1>
          <p className="page-subtitle">{isEdit ? 'Update event details' : 'Fill in the details to create a new event'}</p>
        </div>

        <form onSubmit={handleSubmit} className="event-form">
          <div className="form-card">
            <h2>Basic Information</h2>
            <div className="form-group">
              <label className="form-label">Event Title *</label>
              <input type="text" className="form-control" placeholder="Enter event title" value={formData.title} onChange={(e) => setFormData({ ...formData, title: e.target.value })} required />
            </div>
            <div className="form-group">
              <label className="form-label">Description</label>
              <textarea className="form-control" rows={5} placeholder="Describe your event..." value={formData.description} onChange={(e) => setFormData({ ...formData, description: e.target.value })} />
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Category</label>
                <select className="form-select" value={formData.category_id} onChange={(e) => setFormData({ ...formData, category_id: e.target.value })}>
                  <option value="">Select category</option>
                  {categories.map(cat => <option key={cat.id} value={cat.id}>{cat.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Organization</label>
                <select className="form-select" value={formData.organization_id} onChange={(e) => setFormData({ ...formData, organization_id: e.target.value })}>
                  <option value="">Select organization</option>
                  {organizations.map(org => <option key={org.id} value={org.id}>{org.name}</option>)}
                </select>
              </div>
            </div>
          </div>

          <div className="form-card">
            <h2>Date & Location</h2>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Start Date & Time *</label>
                <input type="datetime-local" className="form-control" value={formData.start_date} onChange={(e) => setFormData({ ...formData, start_date: e.target.value })} required />
              </div>
              <div className="form-group">
                <label className="form-label">End Date & Time *</label>
                <input type="datetime-local" className="form-control" value={formData.end_date} onChange={(e) => setFormData({ ...formData, end_date: e.target.value })} required />
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Registration Deadline</label>
                <input type="datetime-local" className="form-control" value={formData.registration_deadline} onChange={(e) => setFormData({ ...formData, registration_deadline: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Location *</label>
                <input type="text" className="form-control" placeholder="Event venue" value={formData.location} onChange={(e) => setFormData({ ...formData, location: e.target.value })} required />
              </div>
            </div>
          </div>

          <div className="form-card">
            <h2>Settings</h2>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Max Participants</label>
                <input type="number" className="form-control" placeholder="Leave empty for unlimited" value={formData.max_participants} onChange={(e) => setFormData({ ...formData, max_participants: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Points Reward</label>
                <input type="number" className="form-control" value={formData.points_reward} onChange={(e) => setFormData({ ...formData, points_reward: parseInt(e.target.value) || 0 })} />
              </div>
            </div>
            <div className="form-row">
              <label className="checkbox-label"><input type="checkbox" checked={formData.is_public} onChange={(e) => setFormData({ ...formData, is_public: e.target.checked })} /> Public event</label>
              <label className="checkbox-label"><input type="checkbox" checked={formData.allow_waitlist} onChange={(e) => setFormData({ ...formData, allow_waitlist: e.target.checked })} /> Allow waitlist</label>
            </div>
          </div>

          <div className="form-card">
            <h2>Event Image</h2>
            <div className="image-upload">
              {formData.image ? (
                <div className="image-preview">
                  <img src={formData.image} alt="Event" />
                  <button type="button" onClick={() => setFormData({ ...formData, image: '' })}>Remove</button>
                </div>
              ) : (
                <label className="upload-area">
                  <input type="file" accept="image/*" onChange={handleImageUpload} disabled={uploading} />
                  <Image size={40} />
                  <span>{uploading ? 'Uploading...' : 'Click to upload image'}</span>
                </label>
              )}
            </div>
          </div>

          <div className="form-actions">
            <button type="button" className="btn btn-ghost" onClick={() => navigate('/admin/events')}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              <Save size={18} /> {loading ? 'Saving...' : isEdit ? 'Update Event' : 'Create Event'}
            </button>
          </div>
        </form>
      </div>
      <style>{`
        .create-event-page { min-height: calc(100vh - 70px); }
        .back-btn { display: inline-flex; align-items: center; gap: 8px; color: var(--text-secondary); background: none; border: none; cursor: pointer; margin-bottom: 24px; }
        .back-btn:hover { color: var(--accent-primary); }
        .event-form { max-width: 800px; }
        .form-card { background: var(--card-bg); border: 1px solid var(--border-color); border-radius: var(--radius-lg); padding: 24px; margin-bottom: 24px; }
        .form-card h2 { font-size: 1.1rem; margin-bottom: 20px; padding-bottom: 12px; border-bottom: 1px solid var(--border-color); }
        .form-row { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; }
        .form-group { margin-bottom: 16px; }
        .checkbox-label { display: flex; align-items: center; gap: 10px; cursor: pointer; color: var(--text-secondary); }
        .checkbox-label input { width: 18px; height: 18px; accent-color: var(--accent-primary); }
        .image-upload { border: 2px dashed var(--border-color); border-radius: var(--radius-lg); overflow: hidden; }
        .upload-area { display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 40px; cursor: pointer; color: var(--text-muted); gap: 12px; }
        .upload-area input { display: none; }
        .upload-area:hover { background: var(--bg-tertiary); }
        .image-preview { position: relative; }
        .image-preview img { width: 100%; max-height: 300px; object-fit: cover; }
        .image-preview button { position: absolute; top: 12px; right: 12px; padding: 8px 16px; background: rgba(0,0,0,0.7); color: white; border: none; border-radius: var(--radius-sm); cursor: pointer; }
        .form-actions { display: flex; justify-content: flex-end; gap: 12px; }
        @media (max-width: 576px) { .form-row { grid-template-columns: 1fr; } }
      `}</style>
    </div>
  );
};

export default CreateEvent;

