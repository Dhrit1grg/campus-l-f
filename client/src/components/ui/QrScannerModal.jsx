import { useCallback, useEffect, useRef, useState } from 'react';
import { Camera, ScanLine } from 'lucide-react';
import { Button, Input, Modal } from './index.js';

function parseQrValue(raw) {
  const val = String(raw || '').trim();
  if (!val) return null;
  if (/^\d{6}$/.test(val)) {
    return { type: 'handover', code: val };
  }
  try {
    const url = new URL(val, window.location.origin);
    const handover = url.searchParams.get('handover');
    const claimMatch = url.pathname.match(/\/claims\/([^/]+)/);
    const itemMatch = url.pathname.match(/\/items\/([^/]+)/);
    if (handover && claimMatch) {
      return { type: 'handover', claimId: claimMatch[1], code: handover };
    }
    if (itemMatch) {
      return { type: 'item', itemId: itemMatch[1] };
    }
  } catch {
    /* ignore */
  }
  return { type: 'raw', value: val };
}

export function QrScannerModal({ open, onClose, onScan, title = 'Scan QR Code' }) {
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const [cameraError, setCameraError] = useState('');
  const [manualValue, setManualValue] = useState('');
  const supportsBarcode = typeof window !== 'undefined' && 'BarcodeDetector' in window;

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(t => t.stop());
      streamRef.current = null;
    }
  }, []);

  useEffect(() => {
    if (!open) {
      stopCamera();
      setCameraError('');
      return undefined;
    }

    let cancelled = false;
    let rafId = null;
    let detector = null;

    async function start() {
      if (!navigator.mediaDevices?.getUserMedia) {
        setCameraError('Camera access is not available in this browser. Paste the QR link or 6-digit code below.');
        return;
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'environment' }
        });
        if (cancelled) {
          stream.getTracks().forEach(t => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => {});
        }
        if (supportsBarcode) {
          detector = new window.BarcodeDetector({ formats: ['qr_code'] });
          const scanFrame = async () => {
            if (cancelled || !videoRef.current) return;
            try {
              const codes = await detector.detect(videoRef.current);
              if (codes.length > 0 && codes[0].rawValue) {
                const parsed = parseQrValue(codes[0].rawValue);
                if (parsed) {
                  stopCamera();
                  onScan?.(parsed);
                  onClose?.();
                  return;
                }
              }
            } catch {
              /* ignore frame errors */
            }
            rafId = requestAnimationFrame(scanFrame);
          };
          rafId = requestAnimationFrame(scanFrame);
        }
      } catch {
        if (!cancelled) {
          setCameraError('Could not access camera. Allow camera permission or paste the code below.');
        }
      }
    }

    start();
    return () => {
      cancelled = true;
      if (rafId) cancelAnimationFrame(rafId);
      stopCamera();
    };
  }, [open, onClose, onScan, stopCamera, supportsBarcode]);

  function handleManualSubmit(e) {
    e.preventDefault();
    const parsed = parseQrValue(manualValue);
    if (!parsed) return;
    setManualValue('');
    onScan?.(parsed);
    onClose?.();
  }

  return (
    <Modal open={open} onClose={onClose} title={title}>
      <div className="stack-md">
        <div
          style={{
            position: 'relative',
            borderRadius: 'var(--radius-md)',
            overflow: 'hidden',
            background: '#1C1B18',
            minHeight: 210,
            display: 'grid',
            placeItems: 'center'
          }}
        >
          {cameraError ? (
            <div className="stack-xs" style={{ padding: 'var(--space-4)', color: '#F3F0E9', textAlign: 'center' }}>
              <Camera size={24} style={{ marginInline: 'auto' }} />
              <span className="text-xs">{cameraError}</span>
            </div>
          ) : (
            <>
              <video
                ref={videoRef}
                muted
                playsInline
                style={{ width: '100%', maxHeight: 260, objectFit: 'cover', display: 'block' }}
              />
              {!supportsBarcode && (
                <div
                  className="text-xs"
                  style={{
                    position: 'absolute',
                    bottom: 8,
                    left: 8,
                    right: 8,
                    padding: '6px 10px',
                    borderRadius: 6,
                    background: 'rgba(28, 27, 24, 0.85)',
                    color: '#F3F0E9',
                    textAlign: 'center'
                  }}
                >
                  Live auto-detect requires Chrome/Edge BarcodeDetector; paste code or URL below.
                </div>
              )}
            </>
          )}
        </div>

        <form className="row-sm" onSubmit={handleManualSubmit}>
          <Input
            placeholder="Paste scanned QR link or 6-digit handover code…"
            value={manualValue}
            onChange={e => setManualValue(e.target.value)}
          />
          <Button type="submit">
            <ScanLine size={16} /> Apply
          </Button>
        </form>
      </div>
    </Modal>
  );
}
