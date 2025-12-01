import { useState, useEffect } from 'react';
import { certificatesAPI } from '../services/api';
import { Award, Download, Calendar, ExternalLink } from 'lucide-react';
import { format } from 'date-fns';
import toast from 'react-hot-toast';

const Certificates = () => {
  const [certificates, setCertificates] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => { loadCertificates(); }, []);

  const loadCertificates = async () => {
    try {
      const response = await certificatesAPI.getAll();
      setCertificates(response.data.data || []);
    } catch (error) {
      console.error('Error loading certificates:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = async (cert) => {
    try {
      const response = await certificatesAPI.download(cert.id);
      window.open(response.data.data.download_url, '_blank');
    } catch (error) {
      toast.error('Failed to download certificate');
    }
  };

  return (
    <div className="certificates-page">
      <div className="container py-4">
        <div className="page-header">
          <h1 className="page-title">My Certificates</h1>
          <p className="page-subtitle">Certificates earned from event participation</p>
        </div>
        
        {loading ? (
          <div className="loading-state"><div className="spinner"></div></div>
        ) : certificates.length > 0 ? (
          <div className="certificates-grid">
            {certificates.map(cert => (
              <div key={cert.id} className="certificate-card">
                <div className="cert-icon"><Award size={40} /></div>
                <div className="cert-content">
                  <h3>{cert.event_title}</h3>
                  <p className="cert-date"><Calendar size={14} /> {format(new Date(cert.event_date), 'MMMM d, yyyy')}</p>
                  <p className="cert-number">#{cert.certificate_number}</p>
                </div>
                <div className="cert-actions">
                  <button className="btn btn-primary btn-sm" onClick={() => handleDownload(cert)}>
                    <Download size={16} /> Download
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="empty-state">
            <Award size={64} />
            <h3>No certificates yet</h3>
            <p>Certificates are awarded after attending events.</p>
          </div>
        )}
      </div>
      <style>{`
        .certificates-page { min-height: calc(100vh - 70px); }
        .certificates-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(350px, 1fr)); gap: 24px; }
        .certificate-card { background: var(--card-bg); border: 1px solid var(--border-color); border-radius: var(--radius-lg); padding: 24px; display: flex; flex-direction: column; align-items: center; text-align: center; transition: all var(--transition-fast); }
        .certificate-card:hover { border-color: var(--accent-primary); box-shadow: var(--shadow-glow); }
        .cert-icon { width: 80px; height: 80px; background: var(--accent-gradient); border-radius: 50%; display: flex; align-items: center; justify-content: center; color: white; margin-bottom: 20px; }
        .cert-content { margin-bottom: 20px; }
        .cert-content h3 { font-size: 1.1rem; margin-bottom: 8px; }
        .cert-date { display: flex; align-items: center; justify-content: center; gap: 6px; color: var(--text-secondary); font-size: 0.9rem; margin-bottom: 4px; }
        .cert-number { color: var(--text-muted); font-size: 0.8rem; font-family: var(--font-mono); }
        .cert-actions .btn { display: flex; align-items: center; gap: 6px; }
        .empty-state { text-align: center; padding: 80px 20px; }
        .empty-state svg { color: var(--text-muted); margin-bottom: 16px; opacity: 0.5; }
        .empty-state h3 { margin-bottom: 8px; }
        .empty-state p { color: var(--text-secondary); }
        .loading-state { display: flex; justify-content: center; padding: 60px; }
      `}</style>
    </div>
  );
};

export default Certificates;

