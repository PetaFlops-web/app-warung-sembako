import { useEffect, useRef, type KeyboardEvent } from 'react';
import { User, X } from 'lucide-react';
import { Button } from '../ui/Button';
import type { AuthUser, UserRole } from '../../types/auth';

export interface ProfileModalProps {
  isOpen: boolean;
  user: AuthUser | null;
  fallbackName: string;
  fallbackRole: UserRole;
  onClose: () => void;
}

const FOCUSABLE_SELECTOR =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

// Modal informasi akun (hanya baca) untuk OWNER dan KEEPER.
export function ProfileModal({
  isOpen,
  user,
  fallbackName,
  fallbackRole,
  onClose,
}: ProfileModalProps) {
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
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

    const focusTimer = window.requestAnimationFrame(() => {
      closeButtonRef.current?.focus();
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

    const handleKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  const handleDialogKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== 'Tab' || !dialogRef.current) {
      return;
    }

    const focusableElements = Array.from(
      dialogRef.current.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR),
    );
    if (focusableElements.length === 0) {
      return;
    }

    const first = focusableElements[0];
    const last = focusableElements[focusableElements.length - 1];

    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  };

  if (!isOpen) {
    return null;
  }

  const displayName = user?.name ?? fallbackName;
  const displayUsername = user?.username ?? '—';
  const displayEmail = user?.email ?? '—';
  const displayRole = user?.role ?? fallbackRole;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-text-primary/50 p-4"
      onClick={onClose}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="profile-modal-title"
        onClick={(event) => event.stopPropagation()}
        onKeyDown={handleDialogKeyDown}
        className="w-full max-w-md rounded-dialog border border-border bg-surface p-6"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-control bg-primary-soft text-primary">
              <User className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h2 id="profile-modal-title" className="text-heading-3 text-text-primary">
                Profil Akun
              </h2>
              <p className="text-caption text-text-secondary">
                Informasi akun yang sedang aktif.
              </p>
            </div>
          </div>

          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            aria-label="Tutup profil akun"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-control border border-border bg-surface text-text-secondary hover:bg-surface-subtle hover:text-text-primary cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <dl className="mt-5 space-y-3 border-t border-border pt-4 text-body">
          <div className="flex items-center justify-between gap-4">
            <dt className="text-caption text-text-secondary">Nama Lengkap</dt>
            <dd className="font-semibold text-text-primary text-right">{displayName}</dd>
          </div>
          <div className="flex items-center justify-between gap-4">
            <dt className="text-caption text-text-secondary">Nama Pengguna</dt>
            <dd className="font-medium text-text-primary text-right">{displayUsername}</dd>
          </div>
          <div className="flex items-center justify-between gap-4">
            <dt className="text-caption text-text-secondary">Email</dt>
            <dd className="font-medium text-text-primary text-right">{displayEmail}</dd>
          </div>
          <div className="flex items-center justify-between gap-4">
            <dt className="text-caption text-text-secondary">Peran</dt>
            <dd>
              <span className="inline-flex items-center rounded-pill border border-border bg-primary-soft px-2.5 py-0.5 text-caption font-semibold text-primary">
                {displayRole}
              </span>
            </dd>
          </div>
        </dl>

        <p className="mt-4 rounded-control border border-border bg-surface-subtle px-3.5 py-2.5 text-caption text-text-secondary">
          Pengubahan nama, email, atau kata sandi belum tersedia saat ini.
        </p>

        <div className="mt-5 flex justify-end">
          <Button type="button" variant="secondary" onClick={onClose}>
            Tutup
          </Button>
        </div>
      </div>
    </div>
  );
}
