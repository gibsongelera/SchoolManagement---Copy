import { Component } from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null, errorInfo: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true };
  }

  componentDidCatch(error, errorInfo) {
    console.error('Error caught by boundary:', error, errorInfo);
    this.setState({ error, errorInfo });
    
    // Log to error tracking service in production
    if (process.env.NODE_ENV === 'production') {
      // Example: Sentry.captureException(error);
    }
  }

  handleReset = () => {
    this.setState({ hasError: false, error: null, errorInfo: null });
    window.location.href = '/';
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="error-boundary-container">
          <div className="error-boundary-content">
            <div className="error-icon">
              <AlertTriangle size={64} />
            </div>
            <h1>Oops! Something went wrong</h1>
            <p>We're sorry for the inconvenience. The application encountered an unexpected error.</p>
            
            {process.env.NODE_ENV === 'development' && this.state.error && (
              <details className="error-details">
                <summary>Error Details (Development Only)</summary>
                <pre>{this.state.error.toString()}</pre>
                <pre>{this.state.errorInfo?.componentStack}</pre>
              </details>
            )}
            
            <div className="error-actions">
              <button onClick={this.handleReset} className="btn btn-primary">
                <RefreshCw size={18} />
                Go to Home
              </button>
              <button onClick={() => window.location.reload()} className="btn btn-outline-primary">
                Refresh Page
              </button>
            </div>
          </div>

          <style>{`
            .error-boundary-container {
              min-height: 100vh;
              display: flex;
              align-items: center;
              justify-content: center;
              padding: 20px;
              background: var(--bg-primary);
            }
            
            .error-boundary-content {
              max-width: 600px;
              text-align: center;
              background: var(--card-bg);
              padding: 48px 32px;
              border-radius: var(--radius-xl);
              border: 1px solid var(--border-color);
            }
            
            .error-icon {
              color: var(--danger);
              margin-bottom: 24px;
            }
            
            .error-boundary-content h1 {
              font-size: 1.75rem;
              margin-bottom: 12px;
            }
            
            .error-boundary-content p {
              color: var(--text-secondary);
              margin-bottom: 32px;
            }
            
            .error-details {
              text-align: left;
              margin: 24px 0;
              padding: 16px;
              background: var(--bg-tertiary);
              border-radius: var(--radius-md);
              border: 1px solid var(--border-color);
            }
            
            .error-details summary {
              cursor: pointer;
              font-weight: 600;
              margin-bottom: 12px;
              color: var(--text-primary);
            }
            
            .error-details pre {
              font-size: 0.85rem;
              color: var(--danger);
              overflow-x: auto;
              padding: 8px 0;
            }
            
            .error-actions {
              display: flex;
              gap: 12px;
              justify-content: center;
              flex-wrap: wrap;
            }
            
            .error-actions .btn {
              display: flex;
              align-items: center;
              gap: 8px;
            }
          `}</style>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
