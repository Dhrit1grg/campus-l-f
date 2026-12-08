import { X } from 'lucide-react';
import { useToast } from '../../context/ToastContext.jsx';

export function ToastContainer() {
  const { toasts, dismissToast } = useToast();

  if (!toasts.length) return null;

  return (
    <div className="ui-toast-stack" aria-live="polite" aria-atomic="true">
      {toasts.map(item => (
        <div key={item.id} className={`ui-toast ui-toast--${item.variant}`} role="status">
          <div className="stack-xs">
            {item.title && <strong className="text-sm">{item.title}</strong>}
            <span className="text-sm">{item.message}</span>
            {item.actionLabel && item.onAction && (
              <button
                type="button"
                className="text-xs"
                style={{
                  background: 'none',
                  border: 'none',
                  padding: 0,
                  color: 'var(--color-primary)',
                  fontWeight: 600,
                  textAlign: 'left'
                }}
                onClick={() => {
                  item.onAction();
                  dismissToast(item.id);
                }}
              >
                {item.actionLabel}
              </button>
            )}
          </div>
          <button
            type="button"
            aria-label="Dismiss notification"
            onClick={() => dismissToast(item.id)}
            style={{ background: 'none', border: 'none', padding: 4, color: 'var(--color-text-subtle)' }}
          >
            <X size={16} />
          </button>
        </div>
      ))}
    </div>
  );
}
