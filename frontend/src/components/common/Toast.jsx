import { useEffect } from 'react';
import { CheckCircle2, Info, X, XCircle } from 'lucide-react';

export function Toast({ message, type = 'info', onClose, durationMs = 4000 }) {
  useEffect(() => {
    if (!message || !onClose || durationMs <= 0) return undefined;
    const timer = setTimeout(() => {
      onClose();
    }, durationMs);
    return () => clearTimeout(timer);
  }, [message, onClose, durationMs]);

  if (!message) return null;

  const styles = {
    success: 'border-emerald-200 bg-white text-navy',
    error: 'border-red-200 bg-white text-navy',
    info: 'border-orange-200 bg-white text-navy',
  };

  const icons = {
    success: <CheckCircle2 className="h-5 w-5 text-emerald-600" />,
    error: <XCircle className="h-5 w-5 text-red-600" />,
    info: <Info className="h-5 w-5 text-primary" />,
  };

  return (
    <div
      role="status"
      className={`fixed bottom-5 right-5 z-50 flex items-center gap-3 rounded-2xl border px-4 py-3 shadow-lg ${styles[type] || styles.info}`}
    >
      {icons[type] || icons.info}
      <span className="text-sm font-medium">{message}</span>
      {onClose && (
        <button
          type="button"
          onClick={onClose}
          aria-label="Close notification"
          className="rounded-lg p-1 text-navy-muted hover:bg-cream-dark hover:text-navy"
        >
          <X className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}
