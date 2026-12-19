import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import { X } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { SelectField } from '../../components/ui/SelectField';
import { TextField } from '../../components/ui/TextField';
import type { KeeperItem } from '../../types/keeper';

export type KeeperFormMode = 'add' | 'edit';

export interface KeeperFormSubmitValues {
  nama: string;
  email: string;
  password?: string;
  aktif?: boolean;
}

export interface KeeperFormModalProps {
  isOpen: boolean;
  mode: KeeperFormMode;
  initialKeeper: KeeperItem | null;
  isSubmitting?: boolean;
  serverError?: string | null;
  onClearServerError?: () => void;
  onClose: () => void;
  onSubmit: (values: KeeperFormSubmitValues) => Promise<void> | void;
}

const FOCUSABLE_SELECTOR =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

interface KeeperFormContentProps {
  mode: KeeperFormMode;
  initialKeeper: KeeperItem | null;
  isSubmitting: boolean;
  serverError: string | null;
  onClearServerError?: () => void;
  onClose: () => void;
  onSubmit: (values: KeeperFormSubmitValues) => Promise<void> | void;
}

function KeeperFormContent({
  mode,
  initialKeeper,
  isSubmitting,
  serverError,
  onClearServerError,
  onClose,
  onSubmit,
}: KeeperFormContentProps) {
  const [nama, setNama] = useState(() =>
    mode === 'edit' && initialKeeper ? initialKeeper.nama : '',
  );
  const [email, setEmail] = useState(() =>
    mode === 'edit' && initialKeeper ? initialKeeper.email : '',
  );
  const [password, setPassword] = useState('');
  const [statusValue, setStatusValue] = useState<'true' | 'false'>(() =>
    mode === 'edit' && initialKeeper && !initialKeeper.aktif ? 'false' : 'true',
  );

  const [fieldErrors, setFieldErrors] = useState<{
    nama?: string;
    email?: string;
    password?: string;
  }>({});

  const clearErrorFor = (key: 'nama' | 'email' | 'password') => {
    setFieldErrors((prev) => {
      if (!prev[key]) {
        return prev;
      }
      const next = { ...prev };
      delete next[key];
      return next;
    });
    if (serverError) {
      onClearServerError?.();
    }
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSubmitting) {
      return;
    }

    const trimmedNama = nama.trim();
    const trimmedEmail = email.trim().toLowerCase();
    const nextErrors: { nama?: string; email?: string; password?: string } = {};

    if (!trimmedNama) {
      nextErrors.nama = 'Nama penjaga wajib diisi.';
    } else if (trimmedNama.length > 100) {
      nextErrors.nama = 'Nama maksimal 100 karakter.';
    }

    if (!trimmedEmail) {
      nextErrors.email = 'Email wajib diisi.';
    } else if (!EMAIL_REGEX.test(trimmedEmail)) {
      nextErrors.email = 'Format email tidak valid.';
    } else if (trimmedEmail.length > 150) {
      nextErrors.email = 'Email maksimal 150 karakter.';
    }

    if (mode === 'add') {
      if (!password) {
        nextErrors.password = 'Kata sandi wajib diisi.';
      } else if (password.length < 6) {
        nextErrors.password = 'Kata sandi minimal 6 karakter.';
      } else if (password.length > 128) {
        nextErrors.password = 'Kata sandi maksimal 128 karakter.';
      }
    } else if (password.length > 0) {
      if (password.length < 6) {
        nextErrors.password = 'Kata sandi minimal 6 karakter.';
      } else if (password.length > 128) {
        nextErrors.password = 'Kata sandi maksimal 128 karakter.';
      }
    }

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      return;
    }

    void onSubmit({
      nama: trimmedNama,
      email: trimmedEmail,
      ...(password.length > 0 ? { password } : {}),
      ...(mode === 'edit' ? { aktif: statusValue === 'true' } : {}),
    });
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
      <TextField
        id="keeper-name-input"
        name="nama"
        label="Nama Lengkap"
        placeholder="Contoh: Mbak Sari"
        value={nama}
        maxLength={100}
        required
        disabled={isSubmitting}
        error={fieldErrors.nama}
        onChange={(event) => {
          setNama(event.target.value);
          clearErrorFor('nama');
        }}
      />

      <TextField
        id="keeper-email-input"
        name="email"
        type="email"
        label="Email Login"
        placeholder="Contoh: sari@warung.id"
        value={email}
        maxLength={150}
        required
        autoComplete="off"
        disabled={isSubmitting}
        error={fieldErrors.email}
        onChange={(event) => {
          setEmail(event.target.value);
          clearErrorFor('email');
        }}
      />

      <TextField
        id="keeper-password-input"
        name="password"
        type="password"
        label={mode === 'add' ? 'Kata Sandi' : 'Kata Sandi Baru'}
        placeholder={mode === 'add' ? 'Minimal 6 karakter' : 'Kosongkan jika tidak diubah'}
        helperText={
          mode === 'edit'
            ? 'Isi hanya jika ingin mengganti kata sandi akun ini.'
            : 'Minimal 6 karakter untuk login penjaga.'
        }
        value={password}
        maxLength={128}
        required={mode === 'add'}
        autoComplete="new-password"
        disabled={isSubmitting}
        error={fieldErrors.password}
        onChange={(event) => {
          setPassword(event.target.value);
          clearErrorFor('password');
        }}
      />

      {mode === 'edit' && (
        <SelectField
          id="keeper-status-select"
          name="aktif"
          label="Status Akun"
          value={statusValue}
          disabled={isSubmitting}
          onChange={(event) =>
            setStatusValue(event.target.value === 'false' ? 'false' : 'true')
          }
          options={[
            { value: 'true', label: 'Aktif (Bisa Login)' },
            { value: 'false', label: 'Nonaktif (Akses Diblokir)' },
          ]}
        />
      )}

      {serverError && (
        <div
          role="alert"
          className="rounded-control border border-feedback-danger/30 bg-feedback-danger-bg px-3.5 py-2.5 text-body text-feedback-danger"
        >
          {serverError}
        </div>
      )}

      <div className="flex flex-col gap-3 pt-2 sm:flex-row sm:justify-end">
        <Button
          type="button"
          variant="secondary"
          disabled={isSubmitting}
          onClick={onClose}
          className="w-full sm:w-auto"
        >
          Batal
        </Button>
        <Button
          type="submit"
          variant="primary"
          isLoading={isSubmitting}
          loadingText="Menyimpan..."
          className="w-full sm:w-auto"
        >
          {mode === 'edit' ? 'Simpan Perubahan' : 'Tambah Penjaga'}
        </Button>
      </div>
    </form>
  );
}

// Modal tambah dan ubah akun penjaga (KEEPER) khusus OWNER.
export function KeeperFormModal({
  isOpen,
  mode,
  initialKeeper,
  isSubmitting = false,
  serverError = null,
  onClearServerError,
  onClose,
  onSubmit,
}: KeeperFormModalProps) {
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
      const input = dialogRef.current?.querySelector<HTMLInputElement>('#keeper-name-input');
      input?.focus();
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

  if (!isOpen) {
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

  const formKey = `${mode}-${initialKeeper?.id ?? 'new'}`;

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
        aria-labelledby="keeper-form-title"
        onKeyDown={handleDialogKeyDown}
        onClick={(event) => event.stopPropagation()}
        className="w-full max-w-md rounded-dialog border border-border bg-surface p-6"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 id="keeper-form-title" className="text-heading-3 text-text-primary">
              {mode === 'edit' ? 'Edit Akun Penjaga' : 'Tambah Akun Penjaga'}
            </h2>
            <p className="mt-1 text-caption text-text-secondary">
              {mode === 'edit'
                ? 'Perbarui nama, email, kata sandi, atau status akses akun penjaga.'
                : 'Akun penjaga hanya dapat mencatat barang masuk/keluar dan melihat stok.'}
            </p>
          </div>

          <button
            type="button"
            disabled={isSubmitting}
            onClick={onClose}
            aria-label="Tutup dialog"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-control text-text-secondary hover:bg-surface-subtle disabled:opacity-50 cursor-pointer"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <KeeperFormContent
          key={formKey}
          mode={mode}
          initialKeeper={initialKeeper}
          isSubmitting={isSubmitting}
          serverError={serverError}
          onClearServerError={onClearServerError}
          onClose={onClose}
          onSubmit={onSubmit}
        />
      </div>
    </div>
  );
}
