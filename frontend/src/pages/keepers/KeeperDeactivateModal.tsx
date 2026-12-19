import { useEffect, useRef, type KeyboardEvent } from 'react';
import { AlertTriangle, UserX } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import type { KeeperItem } from '../../types/keeper';

export interface KeeperDeactivateModalProps {
  isOpen: boolean;
  keeper: KeeperItem | null;
  errorMessage?: string | null;
  isSubmitting?: boolean;
  onClose: () => void;
  onConfirm: (keeper: KeeperItem) => Promise<void> | void;
}

const FOCUSABLE_SELECTOR =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

// Dialog konfirmasi penonaktifan akun penjaga (KEEPER) khusus OWNER.
export function KeeperDeactivateModal({
  isOpen,
  keeper,
  errorMessage = null,
  isSubmitting = false,
  onClose,
  onConfirm,
}: KeeperDeactivateModalProps) {
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!isOpen) {
      if (previousFocusRef.current) {
        previousFocusRef.current.focus();
        previousFocusRef.current = null;
      }
      return;
    }

    previousFocusRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;

    const timer = window.requestAnimationFrame(() => {
      const cancelBtn = dialogRef.current?.querySelector<HTMLButtonElement>(
        '#keeper-deactivate-cancel-btn',
      );
      cancelBtn?.focus();
    });

    return () => window.cancelAnimationFrame(timer);
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape' && !isSubmitting) {
        event.preventDefault();
        onClose();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, isSubmitting, onClose]);

  if (!isOpen || !keeper) {
    return null;
  }

  const handleDialogKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== 'Tab' || !dialogRef.current) {
      return;
    }

    const focusable = Array.from(
      dialogRef.current.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR),
    );
    if (focusable.length === 0) {
      return;
    }

    const first = focusable[0];
    const last = focusable[focusable.length - 1];

    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-text-primary/50 p-4"
      onClick={() => {
        if (!isSubmitting) {
          onClose();
        }
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="keeper-deactivate-title"
        aria-describedby="keeper-deactivate-description"
        onKeyDown={handleDialogKeyDown}
        onClick={(event) => event.stopPropagation()}
        className="w-full max-w-md rounded-dialog border border-border bg-surface p-6"
      >
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-control bg-feedback-danger-bg text-feedback-danger">
            <AlertTriangle className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="min-w-0 flex-1">
            <h2 id="keeper-deactivate-title" className="text-heading-3 text-text-primary">
              Nonaktifkan Akun Penjaga
            </h2>
            <p id="keeper-deactivate-description" className="mt-1 text-body text-text-secondary">
              Akun{' '}
              <span className="font-semibold text-text-primary">{keeper.nama}</span> (
              {keeper.email}) akan langsung diblokir dan sesi loginnya dicabut. Anda tetap bisa
              mengaktifkannya kembali kapan saja lewat tombol Edit.
            </p>
          </div>
        </div>

        {errorMessage && (
          <div
            role="alert"
            className="mt-4 rounded-control border border-feedback-danger/30 bg-feedback-danger-bg px-3.5 py-2.5 text-body text-feedback-danger"
          >
            {errorMessage}
          </div>
        )}

        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-end">
          <Button
            id="keeper-deactivate-cancel-btn"
            type="button"
            variant="secondary"
            disabled={isSubmitting}
            onClick={onClose}
            className="w-full sm:w-auto"
          >
            Batal
          </Button>
          <Button
            type="button"
            variant="danger"
            isLoading={isSubmitting}
            loadingText="Menonaktifkan..."
            onClick={() => {
              if (!isSubmitting) {
                void onConfirm(keeper);
              }
            }}
            className="w-full sm:w-auto"
          >
            <span className="inline-flex items-center gap-2">
              <UserX className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Nonaktifkan</span>
            </span>
          </Button>
        </div>
      </div>
    </div>
  );
}
