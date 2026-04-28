import { create } from 'zustand';

export type ToastTone = 'info' | 'success' | 'error';

export interface ToastItem {
  id: string;
  title: string;
  message?: string;
  tone: ToastTone;
  durationMs?: number;
}

export interface ConfirmDialogState {
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel: string;
  tone: 'default' | 'danger';
  resolver: (result: boolean) => void;
}

interface ConfirmOptions {
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: 'default' | 'danger';
}

interface UIState {
  toasts: ToastItem[];
  confirmDialog: ConfirmDialogState | null;
  showToast: (toast: Omit<ToastItem, 'id'>) => void;
  removeToast: (id: string) => void;
  requestConfirm: (options: ConfirmOptions) => Promise<boolean>;
  resolveConfirm: (result: boolean) => void;
}

const createToastId = () => `${Date.now()}-${Math.random().toString(16).slice(2)}`;

export const useUIStore = create<UIState>((set, get) => ({
  toasts: [],
  confirmDialog: null,

  showToast: (toast) => {
    const {
      durationMs = 4000,
      tone = 'info',
      ...rest
    } = toast;

    set((state) => ({
      toasts: [
        ...state.toasts,
        {
          id: createToastId(),
          durationMs,
          tone,
          ...rest,
        },
      ],
    }));
  },

  removeToast: (id) => {
    set((state) => ({
      toasts: state.toasts.filter((toast) => toast.id !== id),
    }));
  },

  requestConfirm: (options) =>
    new Promise((resolve) => {
      const existingDialog = get().confirmDialog;

      if (existingDialog) {
        existingDialog.resolver(false);
      }

      set({
        confirmDialog: {
          title: options.title,
          message: options.message,
          confirmLabel: options.confirmLabel ?? 'Confirm',
          cancelLabel: options.cancelLabel ?? 'Cancel',
          tone: options.tone ?? 'default',
          resolver: resolve,
        },
      });
    }),

  resolveConfirm: (result) => {
    const dialog = get().confirmDialog;

    if (!dialog) {
      return;
    }

    dialog.resolver(result);
    set({ confirmDialog: null });
  },
}));
