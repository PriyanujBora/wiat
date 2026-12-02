import { create } from 'zustand';

export type ToastOptions = {
  message: string;
  /** Bold text on the right; tapping it runs onAction and closes the toast. */
  actionLabel?: string;
  onAction?: () => void;
  durationMs?: number;
};

export type Toast = {
  id: number;
  message: string;
  actionLabel?: string;
  onAction?: () => void;
  durationMs: number;
};

type ToastStore = {
  /** The one toast on screen, or null. A new toast replaces the current one. */
  current: Toast | null;
  dismiss: (id: number) => void;
};

let nextId = 1;

export const useToast = create<ToastStore>()((set) => ({
  current: null,
  dismiss: (id) => set((state) => (state.current?.id === id ? { current: null } : state)),
}));

/** Shows a toast from anywhere, including outside React. Rendered by ToastHost. */
export function showToast({ message, actionLabel, onAction, durationMs = 4000 }: ToastOptions): void {
  useToast.setState({ current: { id: nextId++, message, actionLabel, onAction, durationMs } });
}
