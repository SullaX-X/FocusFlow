import React, { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';

export type ToastType = 'success' | 'error' | 'info' | 'warning';

interface ToastItem {
  id: string;
  message: string;
  type: ToastType;
}

interface ToastContextType {
  showToast: (message: string, type?: ToastType, durationMs?: number) => void;
  success: (message: string, durationMs?: number) => void;
  error: (message: string, durationMs?: number) => void;
  info: (message: string, durationMs?: number) => void;
  warning: (message: string, durationMs?: number) => void;
}

const noop = () => {};

const ToastContext = createContext<ToastContextType>({
  showToast: noop,
  success: noop,
  error: noop,
  info: noop,
  warning: noop,
});

export const useToast = () => useContext(ToastContext);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const timersRef = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());

  const dismiss = useCallback((id: string) => {
    const timer = timersRef.current.get(id);
    if (timer) {
      clearTimeout(timer);
      timersRef.current.delete(id);
    }
    setToasts(prev => prev.filter(t => t.id !== id));
  }, []);

  const showToast = useCallback((message: string, type: ToastType = 'info', durationMs = 3500) => {
    const id = `toast_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    setToasts(prev => [...prev.slice(-3), { id, message, type }]);
    const timer = setTimeout(() => {
      timersRef.current.delete(id);
      setToasts(prev => prev.filter(t => t.id !== id));
    }, durationMs);
    timersRef.current.set(id, timer);
  }, []);

  const success = useCallback((msg: string, durationMs?: number) => showToast(msg, 'success', durationMs), [showToast]);
  const error = useCallback((msg: string, durationMs?: number) => showToast(msg, 'error', durationMs), [showToast]);
  const info = useCallback((msg: string, durationMs?: number) => showToast(msg, 'info', durationMs), [showToast]);
  const warning = useCallback((msg: string, durationMs?: number) => showToast(msg, 'warning', durationMs), [showToast]);

  const value = useMemo(
    () => ({ showToast, success, error, info, warning }),
    [showToast, success, error, info, warning]
  );

  const getIcon = (type: ToastType) => {
    switch (type) {
      case 'success': return 'check_circle';
      case 'error': return 'error';
      case 'warning': return 'warning';
      default: return 'info';
    }
  };

  const getIconColor = (type: ToastType) => {
    switch (type) {
      case 'success': return 'text-theme-success';
      case 'error': return 'text-red-500';
      case 'warning': return 'text-yellow-500';
      default: return 'text-theme-accent';
    }
  };

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="fixed top-4 right-4 z-[2500] flex flex-col gap-2 pointer-events-none max-w-[calc(100vw-2rem)] w-80">
        <AnimatePresence initial={false}>
          {toasts.map(toast => (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, y: -12, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8, scale: 0.96 }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
              onClick={() => dismiss(toast.id)}
              className="pointer-events-auto cursor-pointer bg-theme-card border border-theme-border text-theme-text shadow-2xl rounded-2xl px-4 py-3 flex items-center gap-3"
            >
              <span className={`material-symbols-outlined text-[20px] shrink-0 ${getIconColor(toast.type)}`}>
                {getIcon(toast.type)}
              </span>
              <span className="text-sm font-medium leading-snug flex-1 break-words">{toast.message}</span>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
}
