import { useState, useEffect, useRef, useCallback } from 'react';
import { Html5Qrcode, Html5QrcodeScannerState } from 'html5-qrcode';
import { attendanceAPI } from '../services/api';
import { QrCode, Camera, CheckCircle, XCircle, RefreshCw, AlertTriangle } from 'lucide-react';
import toast from 'react-hot-toast';

const QRScanner = () => {
  const [scanning, setScanning] = useState(false);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [permissionDenied, setPermissionDenied] = useState(false);
  const [processingQR, setProcessingQR] = useState(false);
  const scannerRef = useRef(null);
  const isMountedRef = useRef(true);
  const lastScannedRef = useRef(null);

  useEffect(() => {
    isMountedRef.current = true;
    
    return () => {
      isMountedRef.current = false;
      cleanupScanner();
    };
  }, []);
  
  const cleanupScanner = async () => {
    if (scannerRef.current) {
      try {
        const state = scannerRef.current.getState();
        if (state === Html5QrcodeScannerState.SCANNING) {
          await scannerRef.current.stop();
        }
      } catch (e) {
        // Ignore cleanup errors
        console.debug('Scanner cleanup:', e);
      }
      scannerRef.current = null;
    }
  };

  const startScanner = async () => {
    try {
      setPermissionDenied(false);
      
      // Clean up any existing scanner
      await cleanupScanner();
      
      // Make sure we have the DOM element
      const qrElement = document.getElementById('qr-reader');
      if (!qrElement) {
        toast.error('Scanner element not found');
        return;
      }
      
      const scanner = new Html5Qrcode('qr-reader');
      scannerRef.current = scanner;
      
      // Request camera permission first
      const devices = await Html5Qrcode.getCameras();
      if (!devices || devices.length === 0) {
        toast.error('No camera found on this device');
        return;
      }
      
      await scanner.start(
        { facingMode: 'environment' },
        { 
          fps: 10, 
          qrbox: { width: 250, height: 250 },
          aspectRatio: 1,
          disableFlip: false
        },
        onScanSuccess,
        () => {} // Ignore scan failures
      );
      
      if (isMountedRef.current) {
        setScanning(true);
        lastScannedRef.current = null;
      }
    } catch (error) {
      console.error('Scanner error:', error);
      
      if (error.name === 'NotAllowedError' || error.message?.includes('Permission')) {
        setPermissionDenied(true);
        toast.error('Camera permission denied. Please allow camera access.');
      } else if (error.name === 'NotFoundError') {
        toast.error('No camera found on this device');
      } else {
        toast.error('Failed to start camera. Please check permissions.');
      }
    }
  };

  const stopScanner = useCallback(async () => {
    await cleanupScanner();
    if (isMountedRef.current) {
      setScanning(false);
    }
  }, []);

  const onScanSuccess = useCallback(async (decodedText) => {
    if (!isMountedRef.current) return;
    
    // Prevent duplicate scans of the same QR code
    if (processingQR || lastScannedRef.current === decodedText) {
      return;
    }
    
    setProcessingQR(true);
    lastScannedRef.current = decodedText;
    
    // Stop scanner first
    await cleanupScanner();
    
    if (!isMountedRef.current) return;
    setScanning(false);
    setLoading(true);
    
    try {
      const response = await attendanceAPI.scan(decodedText);
      if (isMountedRef.current) {
        setResult({ success: true, data: response.data.data });
        toast.success('Attendance recorded successfully!');
      }
    } catch (error) {
      if (isMountedRef.current) {
        const errorMessage = error.response?.data?.message || 'Failed to verify QR code';
        setResult({ success: false, message: errorMessage });
        toast.error(errorMessage);
      }
    } finally {
      if (isMountedRef.current) {
        setLoading(false);
        setProcessingQR(false);
      }
    }
  }, [processingQR]);

  const resetScanner = useCallback(() => {
    setResult(null);
    setScanning(false);
    setProcessingQR(false);
    lastScannedRef.current = null;
  }, []);

  return (
    <div className="qr-scanner-page">
      <div className="container py-4">
        <div className="page-header text-center">
          <h1 className="page-title">QR Code Scanner</h1>
          <p className="page-subtitle">Scan event QR codes to record attendance</p>
        </div>

        <div className="scanner-container">
          {!result ? (
            <>
              <div id="qr-reader" className={`scanner-view ${scanning ? 'active' : ''}`}>
                {!scanning && (
                  <div className="scanner-placeholder">
                    <QrCode size={64} />
                    <p>Camera preview will appear here</p>
                  </div>
                )}
              </div>
              
              <div className="scanner-controls">
                {permissionDenied ? (
                  <div className="permission-denied">
                    <AlertTriangle size={24} />
                    <p>Camera access denied</p>
                    <small>Please enable camera permissions in your browser settings</small>
                    <button className="btn btn-primary" onClick={startScanner}>
                      <RefreshCw size={18} /> Try Again
                    </button>
                  </div>
                ) : !scanning ? (
                  <button className="btn btn-primary btn-lg" onClick={startScanner}>
                    <Camera size={20} /> Start Scanner
                  </button>
                ) : (
                  <button className="btn btn-outline-danger btn-lg" onClick={stopScanner}>
                    Stop Scanner
                  </button>
                )}
              </div>
            </>
          ) : (
            <div className={`result-card ${result.success ? 'success' : 'error'}`}>
              <div className="result-icon">
                {result.success ? <CheckCircle size={64} /> : <XCircle size={64} />}
              </div>
              <h2>{result.success ? 'Attendance Recorded!' : 'Scan Failed'}</h2>
              {result.success ? (
                <>
                  <p className="event-title">{result.data?.event?.title}</p>
                  <p className="points">+{result.data?.event?.points_awarded} points earned!</p>
                  <p className="check-in-time">Check-in: {result.data?.check_in_time}</p>
                </>
              ) : (
                <p className="error-message">{result.message}</p>
              )}
              <button className="btn btn-primary btn-lg" onClick={resetScanner}>
                <RefreshCw size={20} /> Scan Another
              </button>
            </div>
          )}

          {loading && (
            <div className="loading-overlay">
              <div className="spinner"></div>
              <p>Verifying attendance...</p>
            </div>
          )}
        </div>

        <div className="scanner-tips">
          <h3>Tips for Scanning</h3>
          <ul>
            <li>Hold your device steady</li>
            <li>Ensure good lighting</li>
            <li>Position the QR code within the scanner frame</li>
            <li>Make sure the QR code is clearly visible</li>
          </ul>
        </div>
      </div>
      <style>{`
        .qr-scanner-page { min-height: calc(100vh - 70px); }
        .scanner-container { max-width: 500px; margin: 0 auto 40px; position: relative; }
        .scanner-view { background: var(--bg-tertiary); border-radius: var(--radius-xl); overflow: hidden; aspect-ratio: 1; }
        .scanner-view.active { background: #000; }
        .scanner-placeholder { display: flex; flex-direction: column; align-items: center; justify-content: center; height: 100%; color: var(--text-muted); gap: 16px; }
        .scanner-controls { text-align: center; margin-top: 24px; }
        .scanner-controls .btn { padding: 14px 32px; }
        .permission-denied {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 12px;
          padding: 24px;
          background: rgba(239, 68, 68, 0.1);
          border-radius: var(--radius-lg);
          color: var(--danger);
        }
        .permission-denied p { margin: 0; font-weight: 600; }
        .permission-denied small { color: var(--text-muted); }
        .permission-denied .btn { margin-top: 8px; }
        .result-card { background: var(--card-bg); border: 1px solid var(--border-color); border-radius: var(--radius-xl); padding: 48px 32px; text-align: center; }
        .result-card.success .result-icon { color: var(--success); }
        .result-card.error .result-icon { color: var(--danger); }
        .result-icon { margin-bottom: 24px; }
        .result-card h2 { margin-bottom: 16px; }
        .event-title { font-size: 1.25rem; color: var(--text-primary); margin-bottom: 8px; }
        .points { color: var(--accent-primary); font-size: 1.5rem; font-weight: 700; margin-bottom: 8px; }
        .check-in-time { color: var(--text-muted); margin-bottom: 24px; }
        .error-message { color: var(--danger); margin-bottom: 24px; }
        .loading-overlay { position: absolute; inset: 0; background: rgba(0, 0, 0, 0.8); display: flex; flex-direction: column; align-items: center; justify-content: center; border-radius: var(--radius-xl); color: white; gap: 16px; }
        .scanner-tips { max-width: 500px; margin: 0 auto; padding: 24px; background: var(--card-bg); border: 1px solid var(--border-color); border-radius: var(--radius-lg); }
        .scanner-tips h3 { margin-bottom: 16px; font-size: 1rem; }
        .scanner-tips ul { list-style: none; padding: 0; margin: 0; }
        .scanner-tips li { padding: 8px 0; color: var(--text-secondary); padding-left: 24px; position: relative; }
        .scanner-tips li::before { content: '✓'; position: absolute; left: 0; color: var(--success); }
        #qr-reader video { border-radius: var(--radius-lg); }
      `}</style>
    </div>
  );
};

export default QRScanner;

