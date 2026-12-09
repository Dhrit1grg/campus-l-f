import { useEffect, useState } from 'react';
import QRCode from 'qrcode';

export function QrCode({ value, size = 140, alt = 'QR code' }) {
  const [src, setSrc] = useState('');

  useEffect(() => {
    let active = true;
    if (!value) {
      setSrc('');
      return undefined;
    }
    QRCode.toDataURL(String(value), {
      margin: 1,
      width: size,
      color: { dark: '#1C1B18', light: '#FFFFFF' }
    })
      .then(url => {
        if (active) setSrc(url);
      })
      .catch(() => {
        if (active) setSrc('');
      });
    return () => {
      active = false;
    };
  }, [value, size]);

  if (!src) return null;
  return (
    <img
      src={src}
      alt={alt}
      width={size}
      height={size}
      style={{
        borderRadius: 'var(--radius-sm)',
        border: '1px solid var(--border)',
        background: '#fff',
        display: 'block'
      }}
    />
  );
}
