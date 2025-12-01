const LoadingScreen = () => {
  return (
    <div className="loading-screen">
      <div className="loading-content">
        <div className="loading-logo">
          <span className="logo-icon">📅</span>
          <span className="logo-text">CampusEvents</span>
        </div>
        <div className="loading-spinner">
          <div className="spinner-ring"></div>
          <div className="spinner-ring"></div>
          <div className="spinner-ring"></div>
        </div>
        <p className="loading-text">Loading...</p>
      </div>

      <style>{`
        .loading-screen {
          position: fixed;
          inset: 0;
          background: var(--bg-primary);
          display: flex;
          align-items: center;
          justify-content: center;
          z-index: 9999;
        }
        
        .loading-content {
          text-align: center;
        }
        
        .loading-logo {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 12px;
          margin-bottom: 40px;
        }
        
        .logo-icon {
          font-size: 3rem;
          animation: bounce 1s ease-in-out infinite;
        }
        
        .logo-text {
          font-size: 2rem;
          font-weight: 700;
          background: var(--accent-gradient);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
        }
        
        .loading-spinner {
          position: relative;
          width: 60px;
          height: 60px;
          margin: 0 auto 24px;
        }
        
        .spinner-ring {
          position: absolute;
          inset: 0;
          border: 3px solid transparent;
          border-top-color: var(--accent-primary);
          border-radius: 50%;
          animation: spin 1.2s linear infinite;
        }
        
        .spinner-ring:nth-child(2) {
          inset: 8px;
          border-top-color: var(--accent-secondary);
          animation-delay: 0.1s;
          animation-direction: reverse;
        }
        
        .spinner-ring:nth-child(3) {
          inset: 16px;
          border-top-color: var(--accent-primary);
          animation-delay: 0.2s;
        }
        
        .loading-text {
          color: var(--text-secondary);
          font-size: 0.9rem;
          animation: pulse 1.5s ease-in-out infinite;
        }
        
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
        
        @keyframes bounce {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-10px); }
        }
        
        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.5; }
        }
      `}</style>
    </div>
  );
};

export default LoadingScreen;

