import { useEffect, useRef, useState, type ChangeEvent, type FormEvent, type KeyboardEvent } from 'react';
import { Button } from '../../components/ui/Button';
import { TextField } from '../../components/ui/TextField';
import type { CategoryItem } from '../../types/category';

// Mode operasi dialog form kategori untuk tambah atau ubah data.
export type CategoryFormMode = 'add' | 'edit';

// Props untuk komponen modal tambah dan edit kategori produk.
export interface CategoryFormModalProps {
  isOpen: boolean;
  mode: CategoryFormMode;
  initialCategory?: CategoryItem | null;
  existingCategories: readonly CategoryItem[];
  isSubmitting?: boolean;
  serverError?: string | null;
  onClearServerError?: () => void;
  onClose: () => void;
  onSubmit: (nama: string) => Promise<void> | void;
}

// Batas maksimal panjang nama kategori sesuai kontrak API.
const MAX_CATEGORY_NAME_LENGTH = 60;

// Selector elemen yang dapat menerima fokus keyboard di dalam dialog.
const FOCUSABLE_SELECTOR =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

// Props untuk konten form di dalam dialog agar state awal terinisialisasi bersih saat modal dibuka.
interface CategoryFormContentProps {
  mode: CategoryFormMode;
  initialCategory: CategoryItem | null;
  existingCategories: readonly CategoryItem[];
  isSubmitting: boolean;
  serverError: string | null;
  onClearServerError?: () => void;
  onClose: () => void;
  onSubmit: (nama: string) => Promise<void> | void;
}

// Konten form tambah/edit kategori yang di-mount ulang setiap kali modal dibuka.
function CategoryFormContent({
  mode,
  initialCategory,
  existingCategories,
  isSubmitting,
  serverError,
  onClearServerError,
  onClose,
  onSubmit,
}: CategoryFormContentProps) {
  // State nilai input nama kategori dan pesan error validasi inline.
  const [nameInput, setNameInput] = useState(() => (mode === 'edit' && initialCategory ? initialCategory.name : ''));
  const [errorMessage, setErrorMessage] = useState<string | undefined>(undefined);

  // Memperbarui nilai input sekaligus menghapus pesan error saat pengguna mengetik ulang.
  const handleNameChange = (event: ChangeEvent<HTMLInputElement>) => {
    setNameInput(event.target.value);

    // Membersihkan pesan error agar pengguna mendapat umpan balik langsung saat memperbaiki isian.
    if (errorMessage) {
      setErrorMessage(undefined);
    }

    if (serverError) {
      onClearServerError?.();
    }
  };

  // Memvalidasi nama kategori sebelum mengirim perubahan ke API.
  const handleFormSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (isSubmitting) {
      return;
    }

    const trimmedName = nameInput.trim();

    // Menolak input kosong setelah pemangkasan spasi.
    if (trimmedName.length === 0) {
      setErrorMessage('Nama kategori wajib diisi.');
      return;
    }

    // Menolak input yang melebihi batas maksimal 60 karakter.
    if (trimmedName.length > MAX_CATEGORY_NAME_LENGTH) {
      setErrorMessage('Nama kategori maksimal 60 karakter.');
      return;
    }

    const normalizedCandidate = trimmedName.toLowerCase();

    // Memeriksa duplikasi nama secara case-insensitive terhadap kategori lain yang sudah ada.
    const isDuplicate = existingCategories.some((category) => {
      if (mode === 'edit' && initialCategory && category.id === initialCategory.id) {
        return false;
      }

      return category.name.trim().toLowerCase() === normalizedCandidate;
    });

    // Menampilkan pesan error apabila nama kategori sudah terdaftar.
    if (isDuplicate) {
      setErrorMessage('Nama kategori sudah digunakan.');
      return;
    }

    onSubmit(trimmedName);
  };

  const submitLabel = mode === 'edit' ? 'Simpan Perubahan' : 'Simpan Kategori';

  return (
    <form onSubmit={handleFormSubmit} noValidate className="mt-5 space-y-6">
      <TextField
        id="category-name-input"
        name="nama"
        label="Nama Kategori"
        value={nameInput}
        onChange={handleNameChange}
        placeholder="Contoh: Minuman"
        helperText="Wajib diisi. Maksimal 60 karakter."
        error={errorMessage ?? serverError ?? undefined}
        disabled={isSubmitting}
        required
        autoComplete="off"
      />

      <div className="flex flex-col gap-3 md:flex-row md:justify-end">
        <Button type="button" variant="secondary" disabled={isSubmitting} onClick={onClose} className="w-full md:w-auto">
          Batal
        </Button>
        <Button
          type="submit"
          variant="primary"
          isLoading={isSubmitting}
          loadingText="Menyimpan..."
          className="w-full md:w-auto"
        >
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}

// Modal reusable untuk menambah atau mengubah nama kategori dengan validasi dan aksesibilitas dialog.
export function CategoryFormModal({
  isOpen,
  mode,
  initialCategory = null,
  existingCategories,
  isSubmitting = false,
  serverError = null,
  onClearServerError,
  onClose,
  onSubmit,
}: CategoryFormModalProps) {
  // Referensi elemen dialog dan elemen pemicu untuk pengelolaan fokus aksesibel.
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  // Menyimpan elemen pemicu dan memindahkan fokus ke input saat modal dibuka, lalu memulihkannya saat ditutup.
  useEffect(() => {
    // Memulihkan fokus ke tombol pemicu saat modal ditutup.
    if (!isOpen) {
      if (previousFocusRef.current) {
        previousFocusRef.current.focus();
        previousFocusRef.current = null;
      }

      return;
    }

    previousFocusRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;

    // Mengarahkan fokus ke input nama kategori setelah dialog dirender.
    const focusTimer = window.requestAnimationFrame(() => {
      const inputElement = dialogRef.current?.querySelector<HTMLInputElement>('#category-name-input');
      inputElement?.focus();
    });

    return () => {
      window.cancelAnimationFrame(focusTimer);
    };
  }, [isOpen]);

  // Menangani penutupan modal lewat tombol Escape dan mengunci scroll body saat terbuka.
  useEffect(() => {
    // Tidak memasang listener dokumen ketika modal dalam kondisi tertutup.
    if (!isOpen) {
      return;
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    // Menutup modal ketika pengguna menekan tombol Escape saat tidak sedang menyimpan.
    const handleDocumentKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape' && !isSubmitting) {
        event.preventDefault();
        onClose();
      }
    };

    document.addEventListener('keydown', handleDocumentKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', handleDocumentKeyDown);
    };
  }, [isOpen, isSubmitting, onClose]);

  // Menahan siklus fokus Tab dan Shift+Tab agar tetap berada di dalam modal.
  const handleDialogKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    // Mengabaikan tombol selain Tab karena Escape ditangani oleh listener dokumen.
    if (event.key !== 'Tab' || !dialogRef.current) {
      return;
    }

    const focusableElements = Array.from(dialogRef.current.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR));

    // Mencegah error apabila tidak ada elemen yang dapat menerima fokus.
    if (focusableElements.length === 0) {
      event.preventDefault();
      return;
    }

    const firstElement = focusableElements[0];
    const lastElement = focusableElements[focusableElements.length - 1];

    // Memutar fokus dari elemen pertama ke terakhir saat menekan Shift+Tab.
    if (event.shiftKey && document.activeElement === firstElement) {
      event.preventDefault();
      lastElement.focus();
    } else if (!event.shiftKey && document.activeElement === lastElement) {
      // Memutar fokus dari elemen terakhir ke pertama saat menekan Tab.
      event.preventDefault();
      firstElement.focus();
    }
  };

  // Tidak merender DOM modal ketika tertutup agar navigasi keyboard halaman tetap bersih.
  if (!isOpen) {
    return null;
  }

  const modalTitle = mode === 'edit' ? 'Edit Kategori' : 'Tambah Kategori';
  const formKey = `${mode}-${initialCategory?.id ?? 'new'}`;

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
        aria-labelledby="category-modal-title"
        onClick={(event) => event.stopPropagation()}
        onKeyDown={handleDialogKeyDown}
        className="w-full max-w-md rounded-dialog border border-border bg-surface p-6"
      >
        <h2 id="category-modal-title" className="text-heading-2 text-text-primary">
          {modalTitle}
        </h2>

        <CategoryFormContent
          key={formKey}
          mode={mode}
          initialCategory={initialCategory}
          existingCategories={existingCategories}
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
