import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Eye, EyeOff, Mail, Lock, ArrowRight } from 'lucide-react';

const Login = () => {
  const [formData, setFormData] = useState({ email: '', password: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const from = location.state?.from?.pathname || '/dashboard';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    const result = await login(formData.email, formData.password);
    
    if (result.success) {
      navigate(from, { replace: true });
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
        <h1>Welcome back</h1>
        <p>Sign in to continue to your account</p>
      </div>

      <form onSubmit={handleSubmit} className="auth-form">
        <div className="form-group">
          <label className="form-label">Email Address</label>
          <div className="input-group">
            <span className="input-icon">
              <Mail size={18} />
            </span>
            <input
              type="email"
              className="form-control"
              placeholder="Enter your email"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              required
            />
          </div>
        </div>

        <div className="form-group">
          <div className="label-row">
            <label className="form-label">Password</label>
            <Link to="/forgot-password" className="forgot-link">Forgot password?</Link>
          </div>
          <div className="input-group">
            <span className="input-icon">
              <Lock size={18} />
            </span>
            <input
              type={showPassword ? 'text' : 'password'}
              className="form-control"
              placeholder="Enter your password"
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
        </div>

        <button type="submit" className="btn btn-primary w-100" disabled={loading}>
          {loading ? (
            <span className="spinner-border spinner-border-sm" />
          ) : (
            <>
              Sign In <ArrowRight size={18} />
            </>
          )}
        </button>
      </form>

      <div className="auth-footer">
        <p>
          Don't have an account? <Link to="/register">Create one</Link>
        </p>
      </div>

      <div className="demo-credentials">
        <p>Demo Credentials:</p>
        <code>admin@campus.edu.ph / admin123</code>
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
          gap: 20px;
        }
        
        .form-group {
          display: flex;
          flex-direction: column;
          gap: 8px;
        }
        
        .label-row {
          display: flex;
          justify-content: space-between;
          align-items: center;
        }
        
        .forgot-link {
          font-size: 0.875rem;
          color: var(--accent-primary);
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
          transition: color var(--transition-fast);
        }
        
        .password-toggle:hover {
          color: var(--text-primary);
        }
        
        .btn {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          height: 48px;
          font-size: 1rem;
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
        
        .demo-credentials {
          margin-top: 20px;
          padding: 16px;
          background: var(--bg-tertiary);
          border-radius: var(--radius-md);
          text-align: center;
        }
        
        .demo-credentials p {
          color: var(--text-muted);
          font-size: 0.8rem;
          margin-bottom: 8px;
        }
        
        .demo-credentials code {
          color: var(--accent-primary);
          font-family: var(--font-mono);
          font-size: 0.85rem;
        }
      `}</style>
    </div>
  );
};

export default Login;

