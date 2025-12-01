import { useState } from 'react';
import { Link } from 'react-router-dom';
import { authAPI } from '../../services/api';
import { Mail, ArrowLeft, Send, CheckCircle } from 'lucide-react';
import toast from 'react-hot-toast';

const ForgotPassword = () => {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      await authAPI.forgotPassword(email);
      setSent(true);
      toast.success('Reset instructions sent to your email');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to send reset email');
    } finally {
      setLoading(false);
    }
  };

  if (sent) {
    return (
      <div className="auth-card animate-slide-up">
        <div className="success-state">
          <div className="success-icon">
            <CheckCircle size={64} />
          </div>
          <h2>Check your email</h2>
          <p>
            We've sent password reset instructions to <strong>{email}</strong>
          </p>
          <p className="text-muted">
            Didn't receive the email? Check your spam folder or try again.
          </p>
          <button 
            className="btn btn-outline-primary"
            onClick={() => setSent(false)}
          >
            Try another email
          </button>
          <Link to="/login" className="back-link">
            <ArrowLeft size={18} />
            Back to login
          </Link>
        </div>

        <style>{`
          .auth-card {
            background: var(--card-bg);
            border: 1px solid var(--border-color);
            border-radius: var(--radius-xl);
            padding: 40px;
            box-shadow: var(--shadow-lg);
          }
          
          .success-state {
            text-align: center;
          }
          
          .success-icon {
            color: var(--success);
            margin-bottom: 24px;
          }
          
          .success-state h2 {
            margin-bottom: 16px;
          }
          
          .success-state p {
            color: var(--text-secondary);
            margin-bottom: 12px;
          }
          
          .success-state .btn {
            margin-top: 24px;
          }
          
          .back-link {
            display: flex;
            align-items: center;
            justify-content: center;
            gap: 8px;
            margin-top: 20px;
            color: var(--text-secondary);
          }
          
          .back-link:hover {
            color: var(--accent-primary);
          }
        `}</style>
      </div>
    );
  }

  return (
    <div className="auth-card animate-slide-up">
      <div className="auth-header">
        <Link to="/" className="auth-logo">
          <span>📅</span>
          <span className="text-gradient">CampusEvents</span>
        </Link>
        <h1>Forgot password?</h1>
        <p>Enter your email and we'll send you reset instructions</p>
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
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>
        </div>

        <button type="submit" className="btn btn-primary w-100" disabled={loading}>
          {loading ? (
            <span className="spinner-border spinner-border-sm" />
          ) : (
            <>
              Send Reset Link <Send size={18} />
            </>
          )}
        </button>
      </form>

      <div className="auth-footer">
        <Link to="/login" className="back-link">
          <ArrowLeft size={18} />
          Back to login
        </Link>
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
        
        .input-group {
          position: relative;
          display: flex;
          align-items: center;
        }
        
        .input-icon {
          position: absolute;
          left: 16px;
          color: var(--text-muted);
        }
        
        .input-group .form-control {
          padding-left: 48px;
        }
        
        .btn {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          height: 48px;
        }
        
        .auth-footer {
          text-align: center;
          margin-top: 24px;
          padding-top: 24px;
          border-top: 1px solid var(--border-color);
        }
        
        .back-link {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          color: var(--text-secondary);
        }
        
        .back-link:hover {
          color: var(--accent-primary);
        }
      `}</style>
    </div>
  );
};

export default ForgotPassword;

