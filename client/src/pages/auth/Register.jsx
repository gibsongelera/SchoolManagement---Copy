import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Eye, EyeOff, Mail, Lock, User, CreditCard, ArrowRight, Building } from 'lucide-react';

const Register = () => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    student_id: '',
    department: '',
    password: '',
    password_confirmation: '',
    role: 'student'
  });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const { register } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setErrors({});

    const result = await register(formData);
    
    if (result.success) {
      navigate('/dashboard');
    } else if (result.errors) {
      setErrors(result.errors);
    }
    
    setLoading(false);
  };

  return (
    <div className="auth-card animate-slide-up">
      <div className="auth-header">
        <Link to="/" className="auth-logo">
          <span>📅</span>
          <span className="text-gradient">CampusEvents</span>
        </Link>
        <h1>Create your account</h1>
        <p>Join the campus community today</p>
      </div>

      <form onSubmit={handleSubmit} className="auth-form">
        <div className="form-group">
          <label className="form-label">Full Name</label>
          <div className="input-group">
            <span className="input-icon">
              <User size={18} />
            </span>
            <input
              type="text"
              className={`form-control ${errors.name ? 'is-invalid' : ''}`}
              placeholder="Enter your full name"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              required
            />
          </div>
          {errors.name && <div className="error-text">{errors.name}</div>}
        </div>

        <div className="form-group">
          <label className="form-label">Email Address</label>
          <div className="input-group">
            <span className="input-icon">
              <Mail size={18} />
            </span>
            <input
              type="email"
              className={`form-control ${errors.email ? 'is-invalid' : ''}`}
              placeholder="Enter your school email"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              required
            />
          </div>
          {errors.email && <div className="error-text">{errors.email}</div>}
        </div>

        <div className="form-row">
          <div className="form-group">
            <label className="form-label">Student ID</label>
            <div className="input-group">
              <span className="input-icon">
                <CreditCard size={18} />
              </span>
              <input
                type="text"
                className={`form-control ${errors.student_id ? 'is-invalid' : ''}`}
                placeholder="e.g., 2024-12345"
                value={formData.student_id}
                onChange={(e) => setFormData({ ...formData, student_id: e.target.value })}
              />
            </div>
            {errors.student_id && <div className="error-text">{errors.student_id}</div>}
          </div>

          <div className="form-group">
            <label className="form-label">Department</label>
            <div className="input-group">
              <span className="input-icon">
                <Building size={18} />
              </span>
              <input
                type="text"
                className="form-control"
                placeholder="e.g., Computer Science"
                value={formData.department}
                onChange={(e) => setFormData({ ...formData, department: e.target.value })}
              />
            </div>
          </div>
        </div>

        <div className="form-group">
          <label className="form-label">I am a</label>
          <div className="role-selector">
            <label className={`role-option ${formData.role === 'student' ? 'selected' : ''}`}>
              <input
                type="radio"
                name="role"
                value="student"
                checked={formData.role === 'student'}
                onChange={(e) => setFormData({ ...formData, role: e.target.value })}
              />
              <span className="role-icon">🎓</span>
              <span>Student</span>
            </label>
            <label className={`role-option ${formData.role === 'faculty' ? 'selected' : ''}`}>
              <input
                type="radio"
                name="role"
                value="faculty"
                checked={formData.role === 'faculty'}
                onChange={(e) => setFormData({ ...formData, role: e.target.value })}
              />
              <span className="role-icon">👨‍🏫</span>
              <span>Faculty</span>
            </label>
          </div>
        </div>

        <div className="form-group">
          <label className="form-label">Password</label>
          <div className="input-group">
            <span className="input-icon">
              <Lock size={18} />
            </span>
            <input
              type={showPassword ? 'text' : 'password'}
              className={`form-control ${errors.password ? 'is-invalid' : ''}`}
              placeholder="Create a password"
              value={formData.password}
              onChange={(e) => setFormData({ ...formData, password: e.target.value })}
              required
            />
            <button
              type="button"
              className="password-toggle"
              onClick={() => setShowPassword(!showPassword)}
            >
              {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>
          {errors.password && <div className="error-text">{errors.password}</div>}
        </div>

        <div className="form-group">
          <label className="form-label">Confirm Password</label>
          <div className="input-group">
            <span className="input-icon">
              <Lock size={18} />
            </span>
            <input
              type={showPassword ? 'text' : 'password'}
              className="form-control"
              placeholder="Confirm your password"
              value={formData.password_confirmation}
              onChange={(e) => setFormData({ ...formData, password_confirmation: e.target.value })}
              required
            />
          </div>
        </div>

        <button type="submit" className="btn btn-primary w-100" disabled={loading}>
          {loading ? (
            <span className="spinner-border spinner-border-sm" />
          ) : (
            <>
              Create Account <ArrowRight size={18} />
            </>
          )}
        </button>
      </form>

      <div className="auth-footer">
        <p>
          Already have an account? <Link to="/login">Sign in</Link>
        </p>
      </div>

      <style>{`
        .auth-card {
          background: var(--card-bg);
          border: 1px solid var(--border-color);
          border-radius: var(--radius-xl);
          padding: 40px;
          box-shadow: var(--shadow-lg);
        }
        
        .auth-header {
          text-align: center;
          margin-bottom: 32px;
        }
        
        .auth-logo {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          font-size: 1.5rem;
          font-weight: 700;
          text-decoration: none;
          margin-bottom: 24px;
        }
        
        .auth-header h1 {
          font-size: 1.75rem;
          margin-bottom: 8px;
        }
        
        .auth-header p {
          color: var(--text-secondary);
        }
        
        .auth-form {
          display: flex;
          flex-direction: column;
          gap: 16px;
        }
        
        .form-row {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 16px;
        }
        
        @media (max-width: 500px) {
          .form-row {
            grid-template-columns: 1fr;
          }
        }
        
        .form-group {
          display: flex;
          flex-direction: column;
          gap: 8px;
        }
        
        .input-group {
          position: relative;
          display: flex;
          align-items: center;
        }
        
        .input-icon {
          position: absolute;
          left: 16px;
          color: var(--text-muted);
          pointer-events: none;
        }
        
        .input-group .form-control {
          padding-left: 48px;
          padding-right: 48px;
        }
        
        .password-toggle {
          position: absolute;
          right: 16px;
          background: none;
          border: none;
          color: var(--text-muted);
          cursor: pointer;
          padding: 0;
          display: flex;
        }
        
        .role-selector {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 12px;
        }
        
        .role-option {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 16px;
          background: var(--bg-tertiary);
          border: 2px solid var(--border-color);
          border-radius: var(--radius-md);
          cursor: pointer;
          transition: all var(--transition-fast);
        }
        
        .role-option:hover {
          border-color: var(--border-light);
        }
        
        .role-option.selected {
          border-color: var(--accent-primary);
          background: rgba(0, 217, 255, 0.1);
        }
        
        .role-option input {
          display: none;
        }
        
        .role-icon {
          font-size: 1.25rem;
        }
        
        .error-text {
          color: var(--danger);
          font-size: 0.8rem;
        }
        
        .is-invalid {
          border-color: var(--danger) !important;
        }
        
        .btn {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          height: 48px;
          font-size: 1rem;
          margin-top: 8px;
        }
        
        .auth-footer {
          text-align: center;
          margin-top: 24px;
          padding-top: 24px;
          border-top: 1px solid var(--border-color);
        }
        
        .auth-footer p {
          color: var(--text-secondary);
        }
        
        .auth-footer a {
          color: var(--accent-primary);
          font-weight: 500;
        }
      `}</style>
    </div>
  );
};

export default Register;

