import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { usersAPI, uploadAPI } from '../services/api';
import { User, Mail, CreditCard, Building, Phone, Camera, Award, Trophy, Calendar, CheckCircle } from 'lucide-react';
import toast from 'react-hot-toast';

const Profile = () => {
  const { user, updateProfile, updatePassword } = useAuth();
  const [activeTab, setActiveTab] = useState('profile');
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    department: ''
  });
  const [passwordData, setPasswordData] = useState({
    current_password: '',
    new_password: '',
    new_password_confirmation: ''
  });
  const [badges, setBadges] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    if (user) {
      setFormData({
        name: user.name || '',
        email: user.email || '',
        phone: user.phone || '',
        department: user.department || ''
      });
      loadUserData();
    }
  }, [user]);

  const loadUserData = async () => {
    try {
      const [userRes, badgesRes] = await Promise.all([
        usersAPI.getOne(user.id),
        usersAPI.getBadges(user.id)
      ]);
      setStats(userRes.data.data?.stats);
      setBadges(badgesRes.data.data || []);
    } catch (error) {
      console.error('Error loading user data:', error);
    }
  };

  const handleProfileUpdate = async (e) => {
    e.preventDefault();
    setLoading(true);
    const result = await updateProfile(formData);
    setLoading(false);
  };

  const handlePasswordUpdate = async (e) => {
    e.preventDefault();
    if (passwordData.new_password !== passwordData.new_password_confirmation) {
      toast.error('Passwords do not match');
      return;
    }
    setLoading(true);
    const result = await updatePassword(
      passwordData.current_password,
      passwordData.new_password,
      passwordData.new_password_confirmation
    );
    if (result.success) {
      setPasswordData({ current_password: '', new_password: '', new_password_confirmation: '' });
    }
    setLoading(false);
  };

  const handleAvatarUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      toast.error('File size must be less than 5MB');
      return;
    }

    setUploading(true);
    try {
      const response = await uploadAPI.upload(file, 'avatar');
      await updateProfile({ avatar: response.data.data.url });
      toast.success('Avatar updated successfully');
    } catch (error) {
      toast.error('Failed to upload avatar');
    } finally {
      setUploading(false);
    }
  };

  const tabs = [
    { id: 'profile', label: 'Profile', icon: User },
    { id: 'badges', label: 'Badges', icon: Award },
    { id: 'security', label: 'Security', icon: CreditCard }
  ];

  return (
    <div className="profile-page">
      <div className="container py-4">
        {/* Profile Header */}
        <div className="profile-header">
          <div className="avatar-section">
            <div className="avatar-wrapper">
              {user?.avatar ? (
                <img src={user.avatar} alt={user.name} className="avatar-image" />
              ) : (
                <div className="avatar-placeholder">
                  {user?.name?.charAt(0).toUpperCase()}
                </div>
              )}
              <label className="avatar-upload">
                <input type="file" accept="image/*" onChange={handleAvatarUpload} disabled={uploading} />
                <Camera size={20} />
              </label>
            </div>
          </div>
          <div className="profile-info">
            <h1>{user?.name}</h1>
            <p className="email">{user?.email}</p>
            <div className="role-badge">
              {user?.role?.replace('_', ' ')}
            </div>
            {user?.student_id && (
              <p className="student-id">ID: {user.student_id}</p>
            )}
          </div>
          <div className="profile-stats">
            <div className="stat">
              <Calendar size={20} />
              <span className="stat-value">{stats?.events_registered || 0}</span>
              <span className="stat-label">Registered</span>
            </div>
            <div className="stat">
              <CheckCircle size={20} />
              <span className="stat-value">{stats?.events_attended || 0}</span>
              <span className="stat-label">Attended</span>
            </div>
            <div className="stat">
              <Trophy size={20} />
              <span className="stat-value">{user?.points || 0}</span>
              <span className="stat-label">Points</span>
            </div>
            <div className="stat">
              <Award size={20} />
              <span className="stat-value">{stats?.badges_earned || 0}</span>
              <span className="stat-label">Badges</span>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="profile-tabs">
          {tabs.map(tab => (
            <button
              key={tab.id}
              className={`tab-btn ${activeTab === tab.id ? 'active' : ''}`}
              onClick={() => setActiveTab(tab.id)}
            >
              <tab.icon size={18} />
              {tab.label}
            </button>
          ))}
        </div>

        {/* Tab Content */}
        <div className="tab-content">
          {activeTab === 'profile' && (
            <div className="profile-form-card">
              <h2>Personal Information</h2>
              <form onSubmit={handleProfileUpdate}>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Full Name</label>
                    <input
                      type="text"
                      className="form-control"
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Email Address</label>
                    <input
                      type="email"
                      className="form-control"
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      required
                      disabled
                    />
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Phone Number</label>
                    <input
                      type="tel"
                      className="form-control"
                      value={formData.phone}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                      placeholder="Optional"
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Department</label>
                    <input
                      type="text"
                      className="form-control"
                      value={formData.department}
                      onChange={(e) => setFormData({ ...formData, department: e.target.value })}
                      placeholder="e.g., Computer Science"
                    />
                  </div>
                </div>
                <button type="submit" className="btn btn-primary" disabled={loading}>
                  {loading ? 'Saving...' : 'Save Changes'}
                </button>
              </form>
            </div>
          )}

          {activeTab === 'badges' && (
            <div className="badges-section">
              <h2>Your Badges ({badges.length})</h2>
              {badges.length > 0 ? (
                <div className="badges-grid">
                  {badges.map(badge => (
                    <div key={badge.id} className="badge-card">
                      <div className="badge-icon" style={{ background: badge.color }}>
                        <Award size={32} />
                      </div>
                      <h3>{badge.name}</h3>
                      <p>{badge.description}</p>
                      <span className="earned-date">
                        Earned on {new Date(badge.earned_at).toLocaleDateString()}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="empty-state">
                  <Award size={48} />
                  <h3>No badges yet</h3>
                  <p>Attend events and participate to earn badges!</p>
                </div>
              )}
            </div>
          )}

          {activeTab === 'security' && (
            <div className="profile-form-card">
              <h2>Change Password</h2>
              <form onSubmit={handlePasswordUpdate}>
                <div className="form-group">
                  <label className="form-label">Current Password</label>
                  <input
                    type="password"
                    className="form-control"
                    value={passwordData.current_password}
                    onChange={(e) => setPasswordData({ ...passwordData, current_password: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">New Password</label>
                  <input
                    type="password"
                    className="form-control"
                    value={passwordData.new_password}
                    onChange={(e) => setPasswordData({ ...passwordData, new_password: e.target.value })}
                    required
                    minLength={8}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Confirm New Password</label>
                  <input
                    type="password"
                    className="form-control"
                    value={passwordData.new_password_confirmation}
                    onChange={(e) => setPasswordData({ ...passwordData, new_password_confirmation: e.target.value })}
                    required
                  />
                </div>
                <button type="submit" className="btn btn-primary" disabled={loading}>
                  {loading ? 'Updating...' : 'Update Password'}
                </button>
              </form>
            </div>
          )}
        </div>
      </div>

      <style>{`
        .profile-page {
          min-height: calc(100vh - 70px);
        }
        
        .profile-header {
          display: flex;
          align-items: center;
          gap: 32px;
          padding: 32px;
          background: var(--card-bg);
          border: 1px solid var(--border-color);
          border-radius: var(--radius-xl);
          margin-bottom: 32px;
        }
        
        .avatar-wrapper {
          position: relative;
          width: 120px;
          height: 120px;
        }
        
        .avatar-image,
        .avatar-placeholder {
          width: 100%;
          height: 100%;
          border-radius: 50%;
          object-fit: cover;
        }
        
        .avatar-placeholder {
          background: var(--accent-gradient);
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 3rem;
          font-weight: 700;
          color: white;
        }
        
        .avatar-upload {
          position: absolute;
          bottom: 0;
          right: 0;
          width: 36px;
          height: 36px;
          background: var(--accent-primary);
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          color: white;
          cursor: pointer;
          transition: transform var(--transition-fast);
        }
        
        .avatar-upload:hover {
          transform: scale(1.1);
        }
        
        .avatar-upload input {
          display: none;
        }
        
        .profile-info {
          flex: 1;
        }
        
        .profile-info h1 {
          font-size: 1.75rem;
          margin-bottom: 4px;
        }
        
        .profile-info .email {
          color: var(--text-secondary);
          margin-bottom: 8px;
        }
        
        .role-badge {
          display: inline-block;
          padding: 4px 12px;
          background: var(--accent-gradient);
          color: white;
          border-radius: 20px;
          font-size: 0.8rem;
          font-weight: 500;
          text-transform: capitalize;
          margin-bottom: 8px;
        }
        
        .student-id {
          color: var(--text-muted);
          font-size: 0.9rem;
        }
        
        .profile-stats {
          display: flex;
          gap: 32px;
        }
        
        .stat {
          display: flex;
          flex-direction: column;
          align-items: center;
          text-align: center;
        }
        
        .stat svg {
          color: var(--accent-primary);
          margin-bottom: 8px;
        }
        
        .stat-value {
          font-size: 1.5rem;
          font-weight: 700;
          color: var(--text-primary);
        }
        
        .stat-label {
          color: var(--text-muted);
          font-size: 0.8rem;
        }
        
        .profile-tabs {
          display: flex;
          gap: 8px;
          margin-bottom: 24px;
        }
        
        .tab-btn {
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 12px 24px;
          background: var(--card-bg);
          border: 1px solid var(--border-color);
          border-radius: var(--radius-md);
          color: var(--text-secondary);
          font-weight: 500;
          cursor: pointer;
          transition: all var(--transition-fast);
        }
        
        .tab-btn:hover {
          color: var(--text-primary);
          border-color: var(--border-light);
        }
        
        .tab-btn.active {
          background: var(--accent-primary);
          border-color: var(--accent-primary);
          color: white;
        }
        
        .tab-content {
          animation: fadeIn 0.3s ease;
        }
        
        .profile-form-card {
          background: var(--card-bg);
          border: 1px solid var(--border-color);
          border-radius: var(--radius-lg);
          padding: 32px;
        }
        
        .profile-form-card h2 {
          font-size: 1.25rem;
          margin-bottom: 24px;
        }
        
        .form-row {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 20px;
          margin-bottom: 20px;
        }
        
        .badges-section h2 {
          margin-bottom: 24px;
        }
        
        .badges-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));
          gap: 20px;
        }
        
        .badge-card {
          background: var(--card-bg);
          border: 1px solid var(--border-color);
          border-radius: var(--radius-lg);
          padding: 24px;
          text-align: center;
        }
        
        .badge-icon {
          width: 64px;
          height: 64px;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          color: white;
          margin: 0 auto 16px;
        }
        
        .badge-card h3 {
          font-size: 1.1rem;
          margin-bottom: 8px;
        }
        
        .badge-card p {
          color: var(--text-secondary);
          font-size: 0.9rem;
          margin-bottom: 12px;
        }
        
        .earned-date {
          color: var(--text-muted);
          font-size: 0.8rem;
        }
        
        .empty-state {
          text-align: center;
          padding: 60px 20px;
          color: var(--text-muted);
        }
        
        .empty-state svg {
          margin-bottom: 16px;
          opacity: 0.5;
        }
        
        .empty-state h3 {
          margin-bottom: 8px;
          color: var(--text-primary);
        }
        
        @media (max-width: 992px) {
          .profile-header {
            flex-direction: column;
            text-align: center;
          }
          
          .profile-info {
            text-align: center;
          }
          
          .profile-stats {
            justify-content: center;
          }
        }
        
        @media (max-width: 768px) {
          .form-row {
            grid-template-columns: 1fr;
          }
          
          .profile-tabs {
            flex-wrap: wrap;
          }
          
          .tab-btn {
            flex: 1;
            justify-content: center;
          }
        }
      `}</style>
    </div>
  );
};

export default Profile;

