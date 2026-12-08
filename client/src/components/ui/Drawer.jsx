import { useEffect } from 'react';
import { X } from 'lucide-react';
import { Button } from './Button.jsx';

export function Drawer({ open, onClose, title, side = 'right', children }) {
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
      className="ui-backdrop ui-drawer-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={event => {
        if (event.target === event.currentTarget) onClose?.();
      }}
    >
      <div className={`ui-drawer ${side === 'bottom' ? 'ui-drawer--bottom' : ''}`}>
        <div className="ui-modal__head">
          <h3>{title}</h3>
          <Button variant="ghost" size="sm" onClick={onClose} aria-label="Close panel">
            <X size={18} />
          </Button>
        </div>
        {children}
      </div>
    </div>
  );
}
