import { useState, useEffect } from 'react';
import { Download, X, Smartphone } from 'lucide-react';
import { promptInstall, isAppInstallable, isRunningAsPWA } from '../utils/pwaInstall';

const InstallPWA = () => {
  const [showPrompt, setShowPrompt] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    // Check if already dismissed
    const wasDismissed = localStorage.getItem('pwa-install-dismissed');
    if (wasDismissed) {
      setDismissed(true);
      return;
    }

    // Check if running as PWA
    if (isRunningAsPWA()) {
      return;
    }

    // Listen for installable event
    const handleInstallable = () => {
      setShowPrompt(true);
    };

    window.addEventListener('pwa-installable', handleInstallable);

    // Check if already installable
    if (isAppInstallable()) {
      setShowPrompt(true);
    }

    return () => {
      window.removeEventListener('pwa-installable', handleInstallable);
    };
  }, []);

  const handleInstall = async () => {
    const installed = await promptInstall();
    if (installed) {
      setShowPrompt(false);
    }
  };

  const handleDismiss = () => {
    setShowPrompt(false);
    setDismissed(true);
    localStorage.setItem('pwa-install-dismissed', 'true');
  };

  if (!showPrompt || dismissed) {
    return null;
  }

  return (
    <div className="pwa-install-banner">
      <div className="pwa-content">
        <div className="pwa-icon">
          <Smartphone size={24} />
        </div>
        <div className="pwa-text">
          <strong>Install Campus Events</strong>
          <span>Add to your home screen for quick access</span>
        </div>
      </div>
      <div className="pwa-actions">
        <button className="btn btn-ghost btn-sm" onClick={handleDismiss}>
          <X size={18} />
        </button>
        <button className="btn btn-primary btn-sm" onClick={handleInstall}>
          <Download size={18} />
          Install
        </button>
      </div>

      <style>{`
        .pwa-install-banner {
          position: fixed;
          bottom: 20px;
          left: 20px;
          right: 20px;
          max-width: 480px;
          margin: 0 auto;
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 16px;
          padding: 16px 20px;
          background: var(--card-bg);
          border: 1px solid var(--border-color);
          border-radius: var(--radius-lg);
          box-shadow: 0 10px 40px rgba(0, 0, 0, 0.3);
          z-index: 1000;
          animation: slideUp 0.3s ease;
        }

        @keyframes slideUp {
          from {
            transform: translateY(100%);
            opacity: 0;
          }
          to {
            transform: translateY(0);
            opacity: 1;
          }
        }

        .pwa-content {
          display: flex;
          align-items: center;
          gap: 16px;
        }

        .pwa-icon {
          width: 48px;
          height: 48px;
          border-radius: var(--radius-md);
          background: var(--accent-gradient);
          display: flex;
          align-items: center;
          justify-content: center;
          color: white;
          flex-shrink: 0;
        }

        .pwa-text {
          display: flex;
          flex-direction: column;
          gap: 2px;
        }

        .pwa-text strong {
          color: var(--text-primary);
          font-size: 0.95rem;
        }

        .pwa-text span {
          color: var(--text-muted);
          font-size: 0.8rem;
        }

        .pwa-actions {
          display: flex;
          align-items: center;
          gap: 8px;
          flex-shrink: 0;
        }

        .btn-sm {
          padding: 8px 16px;
          font-size: 0.85rem;
        }

        @media (max-width: 576px) {
          .pwa-install-banner {
            flex-direction: column;
            align-items: stretch;
            left: 10px;
            right: 10px;
          }

          .pwa-actions {
            justify-content: flex-end;
          }
        }
      `}</style>
    </div>
  );
};

export default InstallPWA;

