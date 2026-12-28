import { useEffect } from 'react';

interface ToastProps {
  message: string;
  actionLabel?: string;
  onAction?: () => void;
  onDismiss: () => void;
}

export function Toast({ message, actionLabel, onAction, onDismiss }: ToastProps) {
  useEffect(() => {
    const timer = window.setTimeout(onDismiss, actionLabel ? 5000 : 2800);
    return () => window.clearTimeout(timer);
  }, [message, actionLabel, onDismiss]);

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-24 lg:bottom-6 left-1/2 -translate-x-1/2 z-50 w-[calc(100%-2rem)] max-w-sm bg-[#1F2421] text-white rounded-xl shadow-lg px-4 py-3 flex items-center justify-between gap-3 animate-sheet-up"
    >
      <span className="text-sm font-medium leading-snug">{message}</span>
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={() => {
            onAction();
            onDismiss();
          }}
          className="min-h-[36px] px-2.5 rounded-lg text-sm font-bold text-[#86EFAC] hover:bg-white/10 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}
