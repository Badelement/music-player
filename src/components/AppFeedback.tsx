'use client';

import { useEffect } from 'react';
import { AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';
import { type ToastItem, useUIStore } from '@/stores/uiStore';

const toneStyles: Record<ToastItem['tone'], { border: string; icon: string; iconNode: React.ReactNode }> = {
  info: {
    border: 'border-[#2b2b2b]',
    icon: 'text-blue-400',
    iconNode: <Info size={16} />,
  },
  success: {
    border: 'border-emerald-500/30',
    icon: 'text-emerald-400',
    iconNode: <CheckCircle2 size={16} />,
  },
  error: {
    border: 'border-red-500/30',
    icon: 'text-red-400',
    iconNode: <AlertTriangle size={16} />,
  },
};

export default function AppFeedback() {
  const toasts = useUIStore((state) => state.toasts);
  const confirmDialog = useUIStore((state) => state.confirmDialog);
  const removeToast = useUIStore((state) => state.removeToast);
  const resolveConfirm = useUIStore((state) => state.resolveConfirm);

  useEffect(() => {
    if (!confirmDialog) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        resolveConfirm(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [confirmDialog, resolveConfirm]);

  return (
    <>
      <div className="pointer-events-none fixed right-4 top-4 z-50 flex w-[min(360px,calc(100vw-2rem))] flex-col gap-3">
        {toasts.map((toast) => (
          <ToastCard
            key={toast.id}
            toast={toast}
            onDismiss={() => removeToast(toast.id)}
          />
        ))}
      </div>

      {confirmDialog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 px-4 backdrop-blur-sm">
          <div className="w-full max-w-md overflow-hidden rounded-2xl border border-[#2a2a2a] bg-[#0a0a0a] shadow-2xl shadow-black/40">
            <div className="border-b border-[#1f1f1f] px-6 py-5">
              <div className="text-[11px] uppercase tracking-[0.22em] text-[#737373]">Confirm Action</div>
              <div className="mt-2 text-lg font-medium text-white">{confirmDialog.title}</div>
              <p className="mt-2 text-sm leading-6 text-[#a1a1a1]">{confirmDialog.message}</p>
            </div>

            <div className="flex items-center justify-end gap-3 px-6 py-4">
              <button
                onClick={() => resolveConfirm(false)}
                className="rounded-lg border border-[#2a2a2a] px-4 py-2 text-sm text-white transition-colors hover:border-[#3a3a3a] hover:bg-[#121212]"
              >
                {confirmDialog.cancelLabel}
              </button>
              <button
                onClick={() => resolveConfirm(true)}
                className={`rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
                  confirmDialog.tone === 'danger'
                    ? 'bg-red-600 text-white hover:bg-red-700'
                    : 'bg-white text-black hover:bg-[#e7e7e7]'
                }`}
              >
                {confirmDialog.confirmLabel}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

function ToastCard({ toast, onDismiss }: { toast: ToastItem; onDismiss: () => void }) {
  useEffect(() => {
    const timeout = window.setTimeout(onDismiss, toast.durationMs ?? 4000);
    return () => window.clearTimeout(timeout);
  }, [onDismiss, toast.durationMs]);

  const toneStyle = toneStyles[toast.tone];

  return (
    <div className={`pointer-events-auto overflow-hidden rounded-2xl border bg-[#050505]/96 shadow-lg shadow-black/30 backdrop-blur-xl ${toneStyle.border}`}>
      <div className="flex items-start gap-3 px-4 py-3">
        <div className={`mt-0.5 ${toneStyle.icon}`}>{toneStyle.iconNode}</div>
        <div className="min-w-0 flex-1">
          <div className="text-sm font-medium text-white">{toast.title}</div>
          {toast.message && (
            <div className="mt-1 text-xs leading-5 text-[#a1a1a1]">{toast.message}</div>
          )}
        </div>
        <button
          onClick={onDismiss}
          className="rounded-lg p-1.5 text-[#737373] transition-colors hover:bg-[#111111] hover:text-white"
          title="Dismiss"
        >
          <X size={14} />
        </button>
      </div>
    </div>
  );
}
