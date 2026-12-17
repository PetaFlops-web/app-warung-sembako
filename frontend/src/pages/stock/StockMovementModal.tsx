import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import { ArrowDownToLine, ArrowUpFromLine } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { SelectField } from '../../components/ui/SelectField';
import { TextField } from '../../components/ui/TextField';
import type { ProductItem } from '../../types/product';
import { formatStockQuantity, hasAtMostThreeDecimals } from '../../utils/stock';

export interface StockMovementModalProps {
  isOpen: boolean;
  products: readonly ProductItem[];
  isSubmitting?: boolean;
  serverError?: string | null;
  onClearServerError?: () => void;
  onClose: () => void;
  onSubmit: (payload: {
    productId: string;
    type: 'IN' | 'OUT';
    quantity: number;
    note: string | null;
  }) => Promise<void> | void;
}

const FOCUSABLE_SELECTOR =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

interface StockMovementFormContentProps {
  products: readonly ProductItem[];
  isSubmitting: boolean;
  serverError: string | null;
  onClearServerError?: () => void;
  onClose: () => void;
  onSubmit: StockMovementModalProps['onSubmit'];
}

function StockMovementFormContent({
  products,
  isSubmitting,
  serverError,
  onClearServerError,
  onClose,
  onSubmit,
}: StockMovementFormContentProps) {
  const [productId, setProductId] = useState(() => products[0]?.id ?? '');
  const [movementType, setMovementType] = useState<'IN' | 'OUT'>('IN');
  const [quantityInput, setQuantityInput] = useState('');
  const [noteInput, setNoteInput] = useState('');
  const [quantityError, setQuantityError] = useState<string | undefined>(undefined);
  const [noteError, setNoteError] = useState<string | undefined>(undefined);
  const [formError, setFormError] = useState<string | null>(null);

  const selectedProduct = products.find((item) => item.id === productId) ?? null;

  const handleFormSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSubmitting) {
      return;
    }

    setFormError(null);
    onClearServerError?.();

    if (!selectedProduct) {
      setFormError('Pilih produk fisik yang valid.');
      return;
    }

    const parsedQty = Number(quantityInput.trim());
    if (quantityInput.trim() === '' || Number.isNaN(parsedQty) || parsedQty <= 0) {
      setQuantityError('Jumlah harus lebih besar dari 0.');
      return;
    }

    if (!hasAtMostThreeDecimals(parsedQty)) {
      setQuantityError('Jumlah maksimal 3 angka desimal.');
      return;
    }

    const trimmedNote = noteInput.trim();
    if (trimmedNote.length > 255) {
      setNoteError('Catatan maksimal 255 karakter.');
      return;
    }

    if (movementType === 'OUT' && parsedQty > selectedProduct.jumlah_stok) {
      setFormError(
        `Stok tidak mencukupi untuk pergerakan keluar. Stok tersedia: ${formatStockQuantity(selectedProduct.jumlah_stok)} ${selectedProduct.satuan}.`
      );
      return;
    }

    void onSubmit({
      productId: selectedProduct.id,
      type: movementType,
      quantity: parsedQty,
      note: trimmedNote.length > 0 ? trimmedNote : null,
    });
  };

  const activeError = formError ?? serverError;

  return (
    <form onSubmit={handleFormSubmit} noValidate className="mt-5 space-y-4">
      {activeError && (
        <div
          role="alert"
          className="rounded-control border border-feedback-danger/30 bg-feedback-danger-bg px-3.5 py-2.5 text-body text-feedback-danger"
        >
          {activeError}
        </div>
      )}

      <SelectField
        id="movement-product-select"
        name="id_produk"
        label="Produk (Fisik)"
        value={productId}
        onChange={(event) => {
          setProductId(event.target.value);
          setFormError(null);
        }}
        options={products.map((item) => ({
          value: item.id,
          label: `${item.nama} (Stok: ${formatStockQuantity(item.jumlah_stok)} ${item.satuan})`,
        }))}
        required
      />

      <SelectField
        id="movement-type-select"
        name="jenis_pergerakan"
        label="Jenis Pergerakan"
        value={movementType}
        onChange={(event) => {
          setMovementType(event.target.value as 'IN' | 'OUT');
          setFormError(null);
        }}
        options={[
          { value: 'IN', label: 'Barang Masuk (IN)' },
          { value: 'OUT', label: 'Barang Keluar (OUT)' },
        ]}
        required
      />

      <TextField
        id="movement-quantity-input"
        name="jumlah"
        type="number"
        step="0.001"
        min="0.001"
        label={`Jumlah${selectedProduct ? ` (${selectedProduct.satuan})` : ''}`}
        value={quantityInput}
        onChange={(event) => {
          setQuantityInput(event.target.value);
          if (quantityError) setQuantityError(undefined);
          if (formError) setFormError(null);
        }}
        placeholder="Contoh: 5"
        helperText="Harus lebih dari 0 · maksimal 3 angka desimal."
        error={quantityError}
        required
      />

      <TextField
        id="movement-note-input"
        name="catatan"
        label="Catatan (Opsional)"
        value={noteInput}
        onChange={(event) => {
          setNoteInput(event.target.value);
          if (noteError) setNoteError(undefined);
        }}
        placeholder="Contoh: Kulakan pagi atau penjualan etalase"
        helperText="Maksimal 255 karakter."
        error={noteError}
      />

      <div className="flex flex-col gap-3 pt-2 md:flex-row md:justify-end">
        <Button type="button" variant="secondary" disabled={isSubmitting} onClick={onClose} className="w-full md:w-auto">
          Batal
        </Button>
        <Button
          type="submit"
          variant="primary"
          isLoading={isSubmitting}
          loadingText="Menyimpan…"
          className="w-full md:w-auto"
        >
          <span className="inline-flex items-center gap-2">
            {movementType === 'IN' ? (
              <ArrowDownToLine className="h-4 w-4 shrink-0" aria-hidden="true" />
            ) : (
              <ArrowUpFromLine className="h-4 w-4 shrink-0" aria-hidden="true" />
            )}
            <span>Simpan Pergerakan</span>
          </span>
        </Button>
      </div>
    </form>
  );
}

export function StockMovementModal({
  isOpen,
  products,
  isSubmitting = false,
  serverError = null,
  onClearServerError,
  onClose,
  onSubmit,
}: StockMovementModalProps) {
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

    previousFocusRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;

    const focusTimer = window.requestAnimationFrame(() => {
      const selectEl = dialogRef.current?.querySelector<HTMLSelectElement>('#movement-product-select');
      selectEl?.focus();
    });

    return () => window.cancelAnimationFrame(focusTimer);
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;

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

  const handleDialogKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== 'Tab' || !dialogRef.current) return;

    const focusableElements = Array.from(dialogRef.current.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR));
    if (focusableElements.length === 0) return;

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

  if (!isOpen) return null;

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
        aria-labelledby="stock-movement-modal-title"
        onClick={(event) => event.stopPropagation()}
        onKeyDown={handleDialogKeyDown}
        className="w-full max-w-md rounded-dialog border border-border bg-surface p-6"
      >
        <h2 id="stock-movement-modal-title" className="text-heading-2 text-text-primary">
          Catat Pergerakan Stok
        </h2>
        <p className="mt-1 text-body text-text-secondary">
          Catat barang masuk atau barang keluar untuk produk fisik.
        </p>
        <StockMovementFormContent
          key={`${isOpen ? 'open' : 'closed'}-${products.length}`}
          products={products}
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
