import { useEffect, useRef, type KeyboardEvent } from 'react';
import { AlertTriangle, Trash2 } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import type { CategoryItem } from '../../types/category';

export interface CategoryDeleteModalProps {
  isOpen: boolean;
  category: CategoryItem | null;
  errorMessage?: string | null;
  isDeleting?: boolean;
  onClose: () => void;
  onConfirm: (category: CategoryItem) => Promise<void> | void;
}

const FOCUSABLE_SELECTOR =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

// Dialog konfirmasi hard delete khusus Kategori dengan manajemen fokus aksesibel.
export function CategoryDeleteModal({
  isOpen,
  category,
  errorMessage = null,
  isDeleting = false,
  onClose,
  onConfirm,
}: CategoryDeleteModalProps) {
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  // Menyimpan elemen pemicu dan memindahkan fokus ke tombol Batal saat modal dibuka, lalu memulihkannya saat ditutup.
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
      const cancelButton = dialogRef.current?.querySelector<HTMLButtonElement>('#category-delete-cancel-btn');
      cancelButton?.focus();
    });

    return () => {
      window.cancelAnimationFrame(focusTimer);
    };
  }, [isOpen]);

  // Menangani penutupan modal lewat tombol Escape dan mengunci scroll body saat terbuka.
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

  if (!isOpen || !category) {
    return null;
  }

  // Menjaga navigasi Tab tetap berada di dalam dialog selama modal terbuka.
  const handleDialogKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== 'Tab' || !dialogRef.current) {
      return;
    }

    const focusableElements = Array.from(dialogRef.current.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR));
    if (focusableElements.length === 0) {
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
        aria-labelledby="category-delete-title"
        aria-describedby="category-delete-description"
        onKeyDown={handleDialogKeyDown}
        onClick={(event) => event.stopPropagation()}
        className="w-full max-w-md rounded-dialog border border-border bg-surface p-6"
      >
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-control bg-feedback-danger-bg text-feedback-danger">
            <AlertTriangle className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="min-w-0 flex-1">
            <h2 id="category-delete-title" className="text-heading-3 text-text-primary">
              Hapus Kategori
            </h2>
            <p id="category-delete-description" className="mt-1 text-body text-text-secondary">
              Apakah Anda yakin ingin menghapus kategori{' '}
              <span className="font-semibold text-text-primary">&ldquo;{category.name}&rdquo;</span> secara permanen?
              Tindakan ini tidak dapat dibatalkan.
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

        <div className="mt-6 flex flex-col gap-3 md:flex-row md:justify-end">
          <Button
            id="category-delete-cancel-btn"
            type="button"
            variant="secondary"
            disabled={isDeleting}
            onClick={onClose}
            className="w-full md:w-auto"
          >
            Batal
          </Button>
          <Button
            type="button"
            variant="danger"
            isLoading={isDeleting}
            loadingText="Menghapus..."
            onClick={() => {
              if (!isDeleting) {
                onConfirm(category);
              }
            }}
            className="w-full md:w-auto"
          >
            <span className="inline-flex items-center gap-2">
              <Trash2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Hapus Kategori</span>
            </span>
          </Button>
        </div>
      </div>
    </div>
  );
}
