import { useEffect } from 'react';
import { X } from 'lucide-react';
import { Button } from './Button.jsx';

export function Modal({ open, onClose, title, children, footer }) {
  useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = event => {
      if (event.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="ui-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={event => {
        if (event.target === event.currentTarget) onClose?.();
      }}
    >
      <div className="ui-modal">
        <div className="ui-modal__head">
          <h3>{title}</h3>
          <Button variant="ghost" size="sm" onClick={onClose} aria-label="Close dialog">
            <X size={18} />
          </Button>
        </div>
        <div>{children}</div>
        {footer && <div className="row-sm" style={{ marginTop: 'var(--space-6)', justifyContent: 'flex-end' }}>{footer}</div>}
      </div>
    </div>
  );
}
