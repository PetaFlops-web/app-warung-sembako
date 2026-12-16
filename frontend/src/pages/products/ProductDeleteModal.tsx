import { useEffect, useRef, type KeyboardEvent } from 'react';
import { AlertTriangle } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import type { ProductItem } from '../../types/product';

export interface ProductDeleteModalProps {
  isOpen: boolean;
  product: ProductItem | null;
  errorMessage?: string | null;
  isDeleting?: boolean;
  onClose: () => void;
  onConfirm: () => void;
}

const FOCUSABLE_SELECTOR =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

// Dialog konfirmasi soft delete produk mengikuti pola aksesibilitas CategoryFormModal.
export function ProductDeleteModal({
  isOpen,
  product,
  errorMessage = null,
  isDeleting = false,
  onClose,
  onConfirm,
}: ProductDeleteModalProps) {
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const cancelButtonRef = useRef<HTMLButtonElement | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!isOpen) {
      if (previousFocusRef.current) {
        previousFocusRef.current.focus();
        previousFocusRef.current = null;
      }
      return;
    }

    previousFocusRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;

    const focusTimer = window.requestAnimationFrame(() => {
      cancelButtonRef.current?.focus();
    });

    return () => {
      window.cancelAnimationFrame(focusTimer);
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleDocumentKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape' && !isDeleting) {
        event.preventDefault();
        onClose();
      }
    };

    document.addEventListener('keydown', handleDocumentKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', handleDocumentKeyDown);
    };
  }, [isOpen, isDeleting, onClose]);

  const handleDialogKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== 'Tab' || !dialogRef.current) {
      return;
    }

    const focusableElements = Array.from(dialogRef.current.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR));

    if (focusableElements.length === 0) {
      event.preventDefault();
      return;
    }

    const firstElement = focusableElements[0];
    const lastElement = focusableElements[focusableElements.length - 1];

    if (event.shiftKey && document.activeElement === firstElement) {
      event.preventDefault();
      lastElement.focus();
    } else if (!event.shiftKey && document.activeElement === lastElement) {
      event.preventDefault();
      firstElement.focus();
    }
  };

  if (!isOpen || !product) {
    return null;
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-text-primary/50 p-4"
      onClick={() => {
        if (!isDeleting) {
          onClose();
        }
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="delete-product-modal-title"
        aria-describedby="delete-product-modal-description"
        onClick={(event) => event.stopPropagation()}
        onKeyDown={handleDialogKeyDown}
        className="w-full max-w-md rounded-dialog border border-border bg-surface p-6"
      >
        <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-control bg-feedback-danger-bg text-feedback-danger">
          <AlertTriangle className="h-5 w-5" aria-hidden="true" />
        </div>
        <h2 id="delete-product-modal-title" className="text-heading-2 text-text-primary">
          Hapus produk ini?
        </h2>

        <p id="delete-product-modal-description" className="mt-3 text-body text-text-secondary">
          <span className="font-semibold text-text-primary">{product.nama}</span> akan dinonaktifkan dan tidak lagi muncul
          di daftar produk (soft delete). Data produk dan riwayat stok tetap tersimpan.
        </p>

        {errorMessage && (
          <div
            role="alert"
            className="mt-4 rounded-control border border-feedback-danger/30 bg-feedback-danger-bg px-3.5 py-2.5 text-body text-feedback-danger"
          >
            {errorMessage}
          </div>
        )}

        <div className="mt-6 flex flex-col-reverse gap-3 md:flex-row md:justify-end">
          <button
            ref={cancelButtonRef}
            type="button"
            disabled={isDeleting}
            onClick={onClose}
            className="inline-flex h-control w-full items-center justify-center rounded-control border border-border bg-surface px-4 text-label text-text-primary transition-colors hover:bg-background focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer md:w-auto"
          >
            Batal
          </button>
          <Button
            type="button"
            variant="danger"
            isLoading={isDeleting}
            loadingText="Menghapus…"
            onClick={onConfirm}
            className="w-full md:w-auto"
          >
            Hapus
          </Button>
        </div>
      </div>
    </div>
  );
}
