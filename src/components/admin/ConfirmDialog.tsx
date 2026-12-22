import { useEffect, type ReactNode } from 'react';
import { AlertTriangle, Loader2, X } from 'lucide-react';

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  loading?: boolean;
  destructive?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = 'Delete',
  cancelLabel = 'Cancel',
  loading = false,
  destructive = true,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  useEffect(() => {
    if (!open) return;
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape' && !loading) {
        onCancel();
      }
    }
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [open, loading, onCancel]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
      className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-[#292B26]/55"
      onClick={() => {
        if (!loading) onCancel();
      }}
    >
      <div
        className="w-full max-w-md bg-white border border-[#DEDAD0] shadow-xl p-6 space-y-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            {destructive && (
              <div className="w-9 h-9 shrink-0 bg-[#9E3F3F]/10 text-[#9E3F3F] flex items-center justify-center">
                <AlertTriangle className="w-4 h-4" aria-hidden="true" />
              </div>
            )}
            <div className="space-y-1">
              <h2
                id="confirm-dialog-title"
                className="font-display text-2xl font-medium text-[#292B26] leading-tight"
              >
                {title}
              </h2>
              <div className="text-sm text-[#5C5E56] leading-relaxed">{description}</div>
            </div>
          </div>
          <button
            type="button"
            aria-label="Close confirmation dialog"
            disabled={loading}
            onClick={onCancel}
            className="p-1 text-[#5C5E56] hover:text-[#292B26] disabled:opacity-40"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="flex items-center justify-end gap-3 pt-2 border-t border-[#DEDAD0]">
          <button
            type="button"
            disabled={loading}
            onClick={onCancel}
            className="h-10 px-4 text-sm font-medium border border-[#DEDAD0] text-[#292B26] hover:bg-[#F7F4EC] disabled:opacity-50 transition-colors"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={onConfirm}
            className={`inline-flex items-center gap-2 h-10 px-5 text-sm font-medium text-white disabled:opacity-50 transition-colors ${
              destructive
                ? 'bg-[#9E3F3F] hover:bg-[#823232]'
                : 'bg-[#174B38] hover:bg-[#10382A]'
            }`}
          >
            {loading && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
            <span>{confirmLabel}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
