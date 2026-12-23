import React, { createContext, useCallback, useContext, useState } from 'react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const dismiss = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback((message, type = 'info', duration = 3400) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev.slice(-3), { id, message, type }]);
    window.setTimeout(() => dismiss(id), duration);
  }, [dismiss]);

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <div className="fixed bottom-5 right-5 z-[100] flex flex-col gap-2.5 max-w-sm w-[calc(100vw-2.5rem)] pointer-events-none">
        {toasts.map((toast) => {
          const Icon =
            toast.type === 'success' ? CheckCircle2 : toast.type === 'error' ? AlertCircle : Info;
          const color =
            toast.type === 'success'
              ? 'border-emerald-500/30 text-emerald-700 dark:text-emerald-300'
              : toast.type === 'error'
              ? 'border-rose-500/30 text-rose-700 dark:text-rose-300'
              : 'border-line text-ink';
          return (
            <div
              key={toast.id}
              className={`pointer-events-auto animate-fade-up flex items-start gap-3 rounded-xl border bg-surface px-4 py-3 shadow-lift ${color}`}
            >
              <Icon className="h-4 w-4 shrink-0 mt-0.5" />
              <p className="text-sm font-medium text-ink flex-1">{toast.message}</p>
              <button
                onClick={() => dismiss(toast.id)}
                className="text-muted hover:text-ink transition-colors"
                aria-label="Close notification"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used inside ToastProvider');
  return ctx;
}
