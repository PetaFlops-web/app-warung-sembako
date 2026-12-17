import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import { SlidersHorizontal } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { SelectField } from '../../components/ui/SelectField';
import { TextField } from '../../components/ui/TextField';
import type { ProductItem } from '../../types/product';
import { formatStockQuantity, hasAtMostThreeDecimals } from '../../utils/stock';

export interface StockAdjustmentModalProps {
  isOpen: boolean;
  products: readonly ProductItem[];
  isSubmitting?: boolean;
  serverError?: string | null;
  onClearServerError?: () => void;
  onClose: () => void;
  onSubmit: (payload: {
    productId: string;
    newStock: number;
    reason: string;
  }) => Promise<void> | void;
}

const FOCUSABLE_SELECTOR =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

interface StockAdjustmentFormContentProps {
  products: readonly ProductItem[];
  isSubmitting: boolean;
  serverError: string | null;
  onClearServerError?: () => void;
  onClose: () => void;
  onSubmit: StockAdjustmentModalProps['onSubmit'];
}

function StockAdjustmentFormContent({
  products,
  isSubmitting,
  serverError,
  onClearServerError,
  onClose,
  onSubmit,
}: StockAdjustmentFormContentProps) {
  const [productId, setProductId] = useState(() => products[0]?.id ?? '');
  const [newStockInput, setNewStockInput] = useState(() =>
    products[0] ? String(products[0].jumlah_stok) : ''
  );
  const [reasonInput, setReasonInput] = useState('');
  const [stockError, setStockError] = useState<string | undefined>(undefined);
  const [reasonError, setReasonError] = useState<string | undefined>(undefined);

  const selectedProduct = products.find((item) => item.id === productId) ?? null;

  const handleProductChange = (nextId: string) => {
    setProductId(nextId);
    const nextProduct = products.find((item) => item.id === nextId);
    setNewStockInput(nextProduct ? String(nextProduct.jumlah_stok) : '');
    setStockError(undefined);
  };

  const handleFormSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSubmitting) {
      return;
    }

    onClearServerError?.();

    if (!selectedProduct) {
      return;
    }

    const parsedNewStock = Number(newStockInput.trim());
    if (newStockInput.trim() === '' || Number.isNaN(parsedNewStock) || parsedNewStock < 0) {
      setStockError('Stok akhir harus berupa angka minimal 0.');
      return;
    }

    if (!hasAtMostThreeDecimals(parsedNewStock)) {
      setStockError('Stok akhir maksimal 3 angka desimal.');
      return;
    }

    const trimmedReason = reasonInput.trim();
    if (trimmedReason.length === 0) {
      setReasonError('Alasan penyesuaian wajib diisi.');
      return;
    }

    if (trimmedReason.length > 255) {
      setReasonError('Alasan maksimal 255 karakter.');
      return;
    }

    void onSubmit({
      productId: selectedProduct.id,
      newStock: parsedNewStock,
      reason: trimmedReason,
    });
  };

  return (
    <form onSubmit={handleFormSubmit} noValidate className="mt-5 space-y-4">
      {serverError && (
        <div
          role="alert"
          className="rounded-control border border-feedback-danger/30 bg-feedback-danger-bg px-3.5 py-2.5 text-body text-feedback-danger"
        >
          {serverError}
        </div>
      )}
      <SelectField
        id="adjustment-product-select"
        name="id_produk"
        label="Produk (Fisik)"
        value={productId}
        onChange={(event) => handleProductChange(event.target.value)}
        options={products.map((item) => ({
          value: item.id,
          label: `${item.nama} (Stok saat ini: ${formatStockQuantity(item.jumlah_stok)} ${item.satuan})`,
        }))}
        required
      />

      <TextField
        id="adjustment-new-stock-input"
        name="jumlah_baru"
        type="number"
        step="0.001"
        min="0"
        label={`Stok Akhir Baru${selectedProduct ? ` (${selectedProduct.satuan})` : ''}`}
        value={newStockInput}
        onChange={(event) => {
          setNewStockInput(event.target.value);
          if (stockError) setStockError(undefined);
        }}
        placeholder="Contoh: 12"
        helperText="Masukkan jumlah stok fisik hasil pemeriksaan akhir (minimal 0, maks 3 desimal)."
        error={stockError}
        required
      />

      <TextField
        id="adjustment-reason-input"
        name="alasan"
        label="Alasan Penyesuaian"
        value={reasonInput}
        onChange={(event) => {
          setReasonInput(event.target.value);
          if (reasonError) setReasonError(undefined);
        }}
        placeholder="Contoh: Hasil stok opname rak etalase"
        helperText="Wajib diisi · maksimal 255 karakter."
        error={reasonError}
        required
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
            <SlidersHorizontal className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Simpan Penyesuaian</span>
          </span>
        </Button>
      </div>
    </form>
  );
}

export function StockAdjustmentModal({
  isOpen,
  products,
  isSubmitting = false,
  serverError = null,
  onClearServerError,
  onClose,
  onSubmit,
}: StockAdjustmentModalProps) {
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
      const selectEl = dialogRef.current?.querySelector<HTMLSelectElement>('#adjustment-product-select');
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
        aria-labelledby="stock-adjustment-modal-title"
        onClick={(event) => event.stopPropagation()}
        onKeyDown={handleDialogKeyDown}
        className="w-full max-w-md rounded-dialog border border-border bg-surface p-6"
      >
        <h2 id="stock-adjustment-modal-title" className="text-heading-2 text-text-primary">
          Penyesuaian Stok (OWNER)
        </h2>
        <p className="mt-1 text-body text-text-secondary">
          Tetapkan jumlah stok akhir hasil pemeriksaan fisik.
        </p>
        <StockAdjustmentFormContent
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
