import { createContext, useCallback, useContext, useMemo, useState } from 'react';

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const dismissToast = useCallback(id => {
    setToasts(prev => prev.filter(t => t.id !== id));
  }, []);

  const addToast = useCallback(
    ({ title, message, variant = 'info', duration = 4000, actionLabel, onAction }) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts(prev => [...prev, { id, title, message, variant, actionLabel, onAction }]);
      if (duration > 0) {
        setTimeout(() => dismissToast(id), duration);
      }
      return id;
    },
    [dismissToast]
  );

  const toast = useMemo(
    () => ({
      show: addToast,
      success: (message, opts = {}) => addToast({ ...opts, message, variant: 'success' }),
      error: (message, opts = {}) => addToast({ ...opts, message, variant: 'danger' }),
      info: (message, opts = {}) => addToast({ ...opts, message, variant: 'info' }),
      warning: (message, opts = {}) => addToast({ ...opts, message, variant: 'warning' }),
      dismiss: dismissToast
    }),
    [addToast, dismissToast]
  );

  const value = useMemo(() => ({ toasts, toast, dismissToast }), [toasts, toast, dismissToast]);

  return <ToastContext.Provider value={value}>{children}</ToastContext.Provider>;
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used inside ToastProvider.');
  return ctx;
}
