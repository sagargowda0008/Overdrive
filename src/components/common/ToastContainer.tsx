import { X } from 'lucide-react';
import { useDemoState } from '../../context/DemoStateContext';

export function ToastContainer() {
  const { toasts, dismissToast } = useDemoState();

  if (toasts.length === 0) return null;

  return (
    <div className="toast-stack" role="region" aria-label="Notifications">
      {toasts.map((toast) => (
        <div key={toast.id} className={`toast-card ${toast.tone}`} role="status">
          <div>
            <div style={{ fontWeight: 700, fontSize: '0.88rem', color: 'var(--ink-primary)' }}>
              {toast.title}
            </div>
            {toast.detail && (
              <div style={{ fontSize: '0.8rem', color: 'var(--ink-muted)', marginTop: 2 }}>
                {toast.detail}
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={() => dismissToast(toast.id)}
            aria-label="Dismiss notification"
            style={{
              background: 'transparent',
              border: 'none',
              padding: 2,
              color: 'var(--ink-subtle)',
              alignSelf: 'flex-start',
            }}
          >
            <X size={15} />
          </button>
        </div>
      ))}
    </div>
  );
}
