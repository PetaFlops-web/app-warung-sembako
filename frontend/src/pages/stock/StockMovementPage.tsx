import { useMemo, useState } from 'react';
import useSWR, { useSWRConfig } from 'swr';
import { ArrowLeftRight, SlidersHorizontal, X } from 'lucide-react';
import { normalizeApiError } from '../../api/client';
import { ApplicationLayout } from '../../components/layout/ApplicationLayout';
import { NAVIGATION_ITEMS, type NavigationKey } from '../../components/layout/navigationItems';
import { Button } from '../../components/ui/Button';
import { SelectField } from '../../components/ui/SelectField';
import { TextField } from '../../components/ui/TextField';
import {
  getInitialFisikProducts,
  MOVEMENT_CONTRACT_MAP,
  MOVEMENT_TYPE_LABELS,
  STOCK_MOVEMENTS_DUMMY_DATA,
} from '../../data/mock/stock';
import { getProducts } from '../../services/product.service';
import {
  createStockAdjustment,
  createStockMovement,
  getStockMovements,
} from '../../services/stock.service';
import type { UserRole } from '../../types/auth';
import type { ProductItem } from '../../types/product';
import type {
  GetStockMovementsParams,
  StockMovementRecord,
  StockMovementType,
} from '../../types/stock';
import { computeStockStatus, formatStockQuantity } from '../../utils/stock';
import { StockAdjustmentModal } from './StockAdjustmentModal';
import { StockMovementModal } from './StockMovementModal';

export type StockMovementUiState = 'ready' | 'loading' | 'error';

export interface StockMovementPageProps {
  userRole: UserRole;
  userName: string;
  initialState?: StockMovementUiState;
  initialEmpty?: boolean;
  onNavSelect?: (key: NavigationKey) => void;
}

const MOVEMENT_PAGE_LIMIT = 20;
const PRODUCT_SELECTOR_LIMIT = 100;

function formatMovementDate(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return isoString;

  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

function getMovementBadgeClass(type: StockMovementType): string {
  switch (type) {
    case 'IN':
      return 'border-stock-normal/30 bg-stock-normal/10 text-stock-normal';
    case 'OUT':
      return 'border-stock-out/30 bg-stock-out/10 text-stock-out';
    case 'ADJUSTMENT':
      return 'border-stock-low/30 bg-stock-low/10 text-stock-low';
    case 'INITIAL':
    default:
      return 'border-border bg-surface-subtle text-text-secondary';
  }
}

export function StockMovementPage({
  userRole,
  userName,
  initialState,
  initialEmpty,
  onNavSelect,
}: StockMovementPageProps) {
  const isOwner = userRole === 'OWNER';
  // Mode preview DEV aktif hanya ketika props simulasi diberikan eksplisit oleh App.tsx.
  const isPreviewMode = initialState !== undefined || initialEmpty !== undefined;
  const { mutate: globalMutate } = useSWRConfig();

  // State khusus mode DEV preview agar tidak memanggil backend saat ?preview=stock dibuka.
  const [previewProducts, setPreviewProducts] = useState<ProductItem[]>(() => getInitialFisikProducts());
  const [previewMovements, setPreviewMovements] = useState<readonly StockMovementRecord[]>(() =>
    initialEmpty ? [] : STOCK_MOVEMENTS_DUMMY_DATA
  );
  const [previewUiState, setPreviewUiState] = useState<StockMovementUiState>(initialState ?? 'ready');
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);

  // State filter dan pagination riwayat pergerakan stok.
  const [typeFilter, setTypeFilter] = useState<string>('ALL');
  const [productFilter, setProductFilter] = useState<string>('ALL');
  const [fromDate, setFromDate] = useState<string>('');
  const [toDate, setToDate] = useState<string>('');
  const [currentPage, setCurrentPage] = useState(1);

  // State modal, proses submit, dan error server.
  const [isMovementModalOpen, setIsMovementModalOpen] = useState(false);
  const [isAdjustmentModalOpen, setIsAdjustmentModalOpen] = useState(false);
  const [isSubmittingMovement, setIsSubmittingMovement] = useState(false);
  const [movementServerError, setMovementServerError] = useState<string | null>(null);
  const [isSubmittingAdjustment, setIsSubmittingAdjustment] = useState(false);
  const [adjustmentServerError, setAdjustmentServerError] = useState<string | null>(null);

  const listQueryParams: GetStockMovementsParams = useMemo(
    () => ({
      ...(productFilter !== 'ALL' ? { id_produk: productFilter } : {}),
      ...(typeFilter !== 'ALL' ? { jenis_pergerakan: typeFilter as StockMovementType } : {}),
      ...(fromDate ? { from: `${fromDate}T00:00:00.000Z` } : {}),
      ...(toDate ? { to: `${toDate}T23:59:59.999Z` } : {}),
      halaman: currentPage,
      limit: MOVEMENT_PAGE_LIMIT,
    }),
    [productFilter, typeFilter, fromDate, toDate, currentPage]
  );

  // Mengambil riwayat pergerakan stok dari backend dengan SWR (scoped per role).
  const movementSwrKey = !isPreviewMode ? (['stock-movements', userRole, listQueryParams] as const) : null;
  const {
    data: movementData,
    error: movementError,
    isLoading: isApiLoading,
    mutate: mutateMovements,
  } = useSWR(movementSwrKey, ([, , params]) => getStockMovements(params));

  // Mengambil produk aktif untuk pilihan produk fisik pada filter dan modal transaksi.
  const productSelectorKey = !isPreviewMode
    ? (['products', userRole, { aktif: 'true', limit: PRODUCT_SELECTOR_LIMIT }] as const)
    : null;
  const { data: productData } = useSWR(productSelectorKey, () =>
    getProducts({ aktif: 'true', limit: PRODUCT_SELECTOR_LIMIT })
  );

  const physicalProducts = useMemo(() => {
    if (isPreviewMode) {
      return previewProducts;
    }
    return (productData?.items ?? []).filter(
      (item) => item.aktif && item.jenis_persediaan === 'fisik'
    );
  }, [isPreviewMode, previewProducts, productData]);

  const filteredPreviewMovements = useMemo(() => {
    return previewMovements.filter((item) => {
      if (typeFilter !== 'ALL' && item.tipe !== typeFilter) return false;
      if (productFilter !== 'ALL' && item.produk.id !== productFilter) return false;

      if (fromDate) {
        const fromTime = Date.parse(`${fromDate}T00:00:00`);
        if (!Number.isNaN(fromTime) && Date.parse(item.dibuat_pada) < fromTime) return false;
      }

      if (toDate) {
        const toTime = Date.parse(`${toDate}T23:59:59.999`);
        if (!Number.isNaN(toTime) && Date.parse(item.dibuat_pada) > toTime) return false;
      }

      return true;
    });
  }, [previewMovements, typeFilter, productFilter, fromDate, toDate]);

  const displayedMovements = isPreviewMode
    ? filteredPreviewMovements
    : (movementData?.items ?? []);
  const paginationMeta = isPreviewMode ? null : (movementData?.meta ?? null);

  const effectiveUiState: StockMovementUiState = isPreviewMode
    ? previewUiState
    : isApiLoading && !movementData
      ? 'loading'
      : movementError
        ? 'error'
        : 'ready';

  // Merevalidasi cache pergerakan stok dan produk setelah mutasi berhasil tanpa menimpa pesan sukses.
  const revalidateStockAndProductCaches = async (successText: string) => {
    try {
      await globalMutate(
        (key) =>
          Array.isArray(key) &&
          (key[0] === 'stock-movements' ||
            key[0] === 'stock-summary' ||
            key[0] === 'products' ||
            key[0] === 'product' ||
            key[0] === 'restock-list'),
        undefined,
        { revalidate: true }
      );
      setFeedbackMessage(successText);
    } catch {
      setFeedbackMessage(`${successText} Riwayat stok belum dapat disegarkan ulang.`);
    }
  };

  const handleOpenMovementModal = () => {
    setMovementServerError(null);
    setIsMovementModalOpen(true);
  };

  const handleCloseMovementModal = () => {
    if (isSubmittingMovement) return;
    setMovementServerError(null);
    setIsMovementModalOpen(false);
  };

  const handleOpenAdjustmentModal = () => {
    if (!isOwner) return;
    setAdjustmentServerError(null);
    setIsAdjustmentModalOpen(true);
  };

  const handleCloseAdjustmentModal = () => {
    if (isSubmittingAdjustment) return;
    setAdjustmentServerError(null);
    setIsAdjustmentModalOpen(false);
  };

  const handleMovementSubmit = async (payload: {
    productId: string;
    type: 'IN' | 'OUT';
    quantity: number;
    note: string | null;
  }) => {
    if (isPreviewMode) {
      const targetProduct = previewProducts.find((item) => item.id === payload.productId);
      if (!targetProduct || targetProduct.jenis_persediaan !== 'fisik') {
        setMovementServerError('Produk non-fisik tidak melacak persediaan stok.');
        return;
      }

      if (payload.type === 'OUT' && payload.quantity > targetProduct.jumlah_stok) {
        setMovementServerError(
          `Stok tidak mencukupi untuk pergerakan keluar. Stok tersedia: ${formatStockQuantity(targetProduct.jumlah_stok)} ${targetProduct.satuan}.`
        );
        return;
      }

      const stockBefore = targetProduct.jumlah_stok;
      const stockAfter = payload.type === 'IN' ? stockBefore + payload.quantity : stockBefore - payload.quantity;
      const nextStatus = computeStockStatus(stockAfter, targetProduct.stok_minimum, 'fisik');

      setPreviewProducts((prev) =>
        prev.map((item) =>
          item.id === targetProduct.id
            ? {
                ...item,
                jumlah_stok: stockAfter,
                status_stok: nextStatus,
              }
            : item
        )
      );

      const newRecord: StockMovementRecord = {
        id: `sim-mov-${Date.now()}`,
        produk: {
          id: targetProduct.id,
          nama: targetProduct.nama,
          satuan: targetProduct.satuan,
        },
        jenis_pergerakan: MOVEMENT_CONTRACT_MAP[payload.type],
        tipe: payload.type,
        jumlah: payload.quantity,
        jumlah_sebelum: stockBefore,
        jumlah_sesudah: stockAfter,
        status_stok_setelah: nextStatus,
        catatan: payload.note,
        dibuat_oleh: {
          id: isOwner ? 1 : 2,
          nama_pengguna: userName,
          peran: userRole,
        },
        dibuat_pada: new Date().toISOString(),
      };

      setPreviewMovements((prev) => [newRecord, ...prev]);
      setIsMovementModalOpen(false);
      setFeedbackMessage(
        `Simulasi: pergerakan ${MOVEMENT_TYPE_LABELS[payload.type]} untuk "${targetProduct.nama}" (${formatStockQuantity(stockBefore)} → ${formatStockQuantity(stockAfter)} ${targetProduct.satuan}) dicatat lokal.`
      );
      return;
    }

    if (isSubmittingMovement) return;
    setIsSubmittingMovement(true);
    setMovementServerError(null);

    try {
      const created = await createStockMovement({
        id_produk: payload.productId,
        jenis_pergerakan: payload.type,
        jumlah: payload.quantity,
        ...(payload.note ? { catatan: payload.note } : {}),
      });

      setIsSubmittingMovement(false);
      setIsMovementModalOpen(false);
      setCurrentPage(1);
      await revalidateStockAndProductCaches(
        `Pergerakan ${MOVEMENT_TYPE_LABELS[payload.type]} untuk "${created.produk.nama}" (${formatStockQuantity(created.jumlah_sebelum)} → ${formatStockQuantity(created.jumlah_sesudah)} ${created.produk.satuan}) berhasil dicatat.`
      );
    } catch (error) {
      const apiError = normalizeApiError(error);
      setMovementServerError(apiError.message);
      setIsSubmittingMovement(false);
    }
  };

  const handleAdjustmentSubmit = async (payload: {
    productId: string;
    newStock: number;
    reason: string;
  }) => {
    if (!isOwner) return;

    if (isPreviewMode) {
      const targetProduct = previewProducts.find((item) => item.id === payload.productId);
      if (!targetProduct || targetProduct.jenis_persediaan !== 'fisik') {
        setAdjustmentServerError('Produk non-fisik tidak melacak persediaan stok.');
        return;
      }

      const stockBefore = targetProduct.jumlah_stok;
      const stockAfter = payload.newStock;
      const diffQuantity = Math.abs(stockAfter - stockBefore);
      const nextStatus = computeStockStatus(stockAfter, targetProduct.stok_minimum, 'fisik');

      setPreviewProducts((prev) =>
        prev.map((item) =>
          item.id === targetProduct.id
            ? {
                ...item,
                jumlah_stok: stockAfter,
                status_stok: nextStatus,
              }
            : item
        )
      );

      const newRecord: StockMovementRecord = {
        id: `sim-adj-${Date.now()}`,
        produk: {
          id: targetProduct.id,
          nama: targetProduct.nama,
          satuan: targetProduct.satuan,
        },
        jenis_pergerakan: 'PENYESUAIAN',
        tipe: 'ADJUSTMENT',
        jumlah: diffQuantity,
        jumlah_sebelum: stockBefore,
        jumlah_sesudah: stockAfter,
        status_stok_setelah: nextStatus,
        catatan: payload.reason,
        dibuat_oleh: {
          id: 1,
          nama_pengguna: userName,
          peran: 'OWNER',
        },
        dibuat_pada: new Date().toISOString(),
      };

      setPreviewMovements((prev) => [newRecord, ...prev]);
      setIsAdjustmentModalOpen(false);
      setFeedbackMessage(
        `Simulasi: penyesuaian stok "${targetProduct.nama}" (${formatStockQuantity(stockBefore)} → ${formatStockQuantity(stockAfter)} ${targetProduct.satuan}) dicatat lokal.`
      );
      return;
    }

    if (isSubmittingAdjustment) return;
    setIsSubmittingAdjustment(true);
    setAdjustmentServerError(null);

    try {
      const created = await createStockAdjustment({
        id_produk: payload.productId,
        jumlah_baru: payload.newStock,
        alasan: payload.reason,
      });

      setIsSubmittingAdjustment(false);
      setIsAdjustmentModalOpen(false);
      setCurrentPage(1);
      await revalidateStockAndProductCaches(
        `Penyesuaian stok "${created.produk.nama}" (${formatStockQuantity(created.jumlah_sebelum)} → ${formatStockQuantity(created.jumlah_sesudah)} ${created.produk.satuan}) berhasil disimpan.`
      );
    } catch (error) {
      const apiError = normalizeApiError(error);
      setAdjustmentServerError(apiError.message);
      setIsSubmittingAdjustment(false);
    }
  };

  const handleNavSelect = (key: NavigationKey) => {
    if (onNavSelect) {
      onNavSelect(key);
      return;
    }
    if (key === 'stock-movements') return;
    const targetItem = NAVIGATION_ITEMS.find((item) => item.key === key);
    setFeedbackMessage(`Simulasi: navigasi ke menu "${targetItem?.label ?? key}" belum dihubungkan ke router.`);
  };

  const movementErrorMessage = movementError
    ? normalizeApiError(movementError).message
    : 'Terjadi kendala saat mengambil riwayat pergerakan stok dari server.';

  return (
    <ApplicationLayout
      pageTitle="Pergerakan Stok"
      userName={userName}
      userRole={userRole}
      activeNavKey="stock-movements"
      onNavSelect={handleNavSelect}
    >
      <div className="space-y-6">
        <section aria-labelledby="stock-page-title" className="space-y-4">
          <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 id="stock-page-title" className="text-heading-1 text-text-primary">
                  Pergerakan Stok
                </h1>
                {isPreviewMode && (
                  <span className="inline-flex items-center rounded-control border border-accent/40 bg-accent/15 px-2.5 py-0.5 text-caption font-semibold text-text-primary">
                    DATA SIMULASI
                  </span>
                )}
              </div>
              <p className="mt-1 text-body text-text-secondary">
                Catat barang masuk, barang keluar, dan pantau riwayat perubahan stok produk fisik.
              </p>
            </div>

            <div className="flex flex-col gap-2 sm:flex-row md:shrink-0">
              {isOwner && (
                <Button type="button" variant="secondary" onClick={handleOpenAdjustmentModal} className="w-full sm:w-auto">
                  <span className="inline-flex items-center gap-2">
                    <SlidersHorizontal className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>Penyesuaian Stok</span>
                  </span>
                </Button>
              )}
              <Button type="button" variant="primary" onClick={handleOpenMovementModal} className="w-full sm:w-auto">
                <span className="inline-flex items-center gap-2">
                  <ArrowLeftRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Catat Pergerakan</span>
                </span>
              </Button>
            </div>
          </div>

          {!isPreviewMode && productData && productData.meta.totalPages > 1 && (
            <div className="rounded-control border border-border bg-primary-soft/60 px-3.5 py-2.5 text-caption text-text-primary">
              Menampilkan {physicalProducts.length} produk fisik dari 100 produk pertama. Produk lainnya belum dimuat ke dropdown.
            </div>
          )}

          {feedbackMessage && (
            <div
              role="status"
              aria-live="polite"
              className="flex items-center justify-between gap-3 rounded-control border border-border bg-surface px-4 py-3 text-body text-text-primary"
            >
              <span>{feedbackMessage}</span>
              <button
                type="button"
                onClick={() => setFeedbackMessage(null)}
                className="inline-flex shrink-0 items-center gap-1 text-caption font-semibold text-primary hover:underline cursor-pointer"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Tutup</span>
              </button>
            </div>
          )}

          <div className="grid grid-cols-1 gap-3 rounded-dialog border border-border bg-surface p-4 sm:grid-cols-2 lg:grid-cols-4">
            <SelectField
              id="filter-movement-type"
              name="typeFilter"
              label="Jenis Pergerakan"
              value={typeFilter}
              onChange={(event) => {
                setTypeFilter(event.target.value);
                setCurrentPage(1);
              }}
              options={[
                { value: 'ALL', label: 'Semua Jenis' },
                { value: 'IN', label: 'Masuk (IN)' },
                { value: 'OUT', label: 'Keluar (OUT)' },
                { value: 'ADJUSTMENT', label: 'Penyesuaian (ADJUSTMENT)' },
                { value: 'INITIAL', label: 'Stok Awal (INITIAL)' },
              ]}
            />

            <SelectField
              id="filter-movement-product"
              name="productFilter"
              label="Produk (Fisik)"
              value={productFilter}
              onChange={(event) => {
                setProductFilter(event.target.value);
                setCurrentPage(1);
              }}
              options={[
                { value: 'ALL', label: 'Semua Produk' },
                ...physicalProducts.map((p) => ({ value: p.id, label: p.nama })),
              ]}
            />

            <TextField
              id="filter-from-date"
              name="fromDate"
              type="date"
              label="Dari Tanggal"
              value={fromDate}
              onChange={(event) => {
                setFromDate(event.target.value);
                setCurrentPage(1);
              }}
            />

            <TextField
              id="filter-to-date"
              name="toDate"
              type="date"
              label="Sampai Tanggal"
              value={toDate}
              onChange={(event) => {
                setToDate(event.target.value);
                setCurrentPage(1);
              }}
            />
          </div>
        </section>

        {effectiveUiState === 'loading' ? (
          <section
            aria-label="Memuat riwayat pergerakan stok"
            aria-busy="true"
            className="rounded-dialog border border-border bg-surface px-6 py-12 text-center text-body text-text-secondary"
          >
            Memuat riwayat pergerakan stok...
          </section>
        ) : effectiveUiState === 'error' ? (
          <section
            role="alert"
            className="rounded-dialog border border-feedback-danger/30 bg-feedback-danger-bg px-6 py-8 text-center"
          >
            <h2 className="text-heading-3 text-feedback-danger">Gagal memuat pergerakan stok</h2>
            <p className="mt-1 text-body text-feedback-danger">{movementErrorMessage}</p>
            <div className="mt-4">
              <Button
                type="button"
                variant="secondary"
                onClick={() => {
                  if (isPreviewMode) {
                    setPreviewUiState('ready');
                  } else {
                    void mutateMovements();
                  }
                }}
              >
                Coba Lagi
              </Button>
            </div>
          </section>
        ) : displayedMovements.length === 0 ? (
          <section
            aria-label="Status riwayat pergerakan stok kosong"
            className="rounded-dialog border border-border bg-surface px-6 py-12 text-center"
          >
            <h2 className="text-heading-3 text-text-primary">Belum ada pergerakan stok</h2>
            <p className="mt-1 text-body text-text-secondary">
              Belum ada catatan pergerakan stok yang sesuai dengan filter saat ini.
            </p>
            <div className="mt-5">
              <Button type="button" variant="primary" onClick={handleOpenMovementModal}>
                <span className="inline-flex items-center gap-2">
                  <ArrowLeftRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Catat Pergerakan</span>
                </span>
              </Button>
            </div>
          </section>
        ) : (
          <section aria-label="Riwayat pergerakan stok" className="space-y-4">
            <div className="hidden overflow-x-auto rounded-dialog border border-border bg-surface md:block">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="border-b border-border text-caption text-text-secondary">
                    <th scope="col" className="w-12 px-4 py-3 font-medium">No.</th>
                    <th scope="col" className="px-4 py-3 font-medium">Waktu</th>
                    <th scope="col" className="px-4 py-3 font-medium">Produk</th>
                    <th scope="col" className="px-4 py-3 font-medium">Jenis</th>
                    <th scope="col" className="px-4 py-3 text-right font-medium">Jumlah</th>
                    <th scope="col" className="px-4 py-3 text-right font-medium">Sebelum → Sesudah</th>
                    <th scope="col" className="px-4 py-3 font-medium">Oleh</th>
                    <th scope="col" className="px-4 py-3 font-medium">Catatan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {displayedMovements.map((item, index) => {
                    const rowNumber =
                      (paginationMeta ? (paginationMeta.page - 1) * paginationMeta.limit : 0) + index + 1;

                    return (
                    <tr key={item.id} className="h-table-row">
                      <td className="w-12 px-4 py-3 text-body text-text-muted tabular-nums">
                        {rowNumber}
                      </td>
                      <td className="px-4 py-3 text-caption text-text-secondary whitespace-nowrap">
                        {formatMovementDate(item.dibuat_pada)}
                      </td>
                      <td className="px-4 py-3 text-body font-medium text-text-primary">
                        {item.produk.nama}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex items-center rounded-control border px-2.5 py-0.5 text-caption font-semibold ${getMovementBadgeClass(item.tipe)}`}
                        >
                          {MOVEMENT_TYPE_LABELS[item.tipe]}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right text-body font-semibold text-text-primary whitespace-nowrap">
                        {formatStockQuantity(item.jumlah)} {item.produk.satuan}
                      </td>
                      <td className="px-4 py-3 text-right text-body text-text-secondary whitespace-nowrap">
                        {formatStockQuantity(item.jumlah_sebelum)} → {formatStockQuantity(item.jumlah_sesudah)}{' '}
                        {item.produk.satuan}
                      </td>
                      <td className="px-4 py-3 text-caption text-text-secondary whitespace-nowrap">
                        {item.dibuat_oleh.nama_pengguna} ({item.dibuat_oleh.peran})
                      </td>
                      <td className="px-4 py-3 text-caption text-text-secondary">
                        {item.catatan ?? '—'}
                      </td>
                    </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <ul className="space-y-3 md:hidden">
              {displayedMovements.map((item, index) => {
                const rowNumber =
                  (paginationMeta ? (paginationMeta.page - 1) * paginationMeta.limit : 0) + index + 1;

                return (
                <li key={item.id} className="rounded-dialog border border-border bg-surface p-4 space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-body font-semibold text-text-primary">
                        <span className="mr-1.5 text-caption font-normal text-text-muted tabular-nums">
                          #{rowNumber}
                        </span>
                        {item.produk.nama}
                      </p>
                      <p className="text-caption text-text-secondary">{formatMovementDate(item.dibuat_pada)}</p>
                    </div>
                    <span
                      className={`inline-flex shrink-0 items-center rounded-control border px-2.5 py-0.5 text-caption font-semibold ${getMovementBadgeClass(item.tipe)}`}
                    >
                      {MOVEMENT_TYPE_LABELS[item.tipe]}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 border-t border-border pt-2.5 text-caption">
                    <div>
                      <p className="text-text-secondary">Jumlah</p>
                      <p className="font-semibold text-text-primary">
                        {formatStockQuantity(item.jumlah)} {item.produk.satuan}
                      </p>
                    </div>
                    <div>
                      <p className="text-text-secondary">Stok Sebelum → Sesudah</p>
                      <p className="font-semibold text-text-primary">
                        {formatStockQuantity(item.jumlah_sebelum)} → {formatStockQuantity(item.jumlah_sesudah)}{' '}
                        {item.produk.satuan}
                      </p>
                    </div>
                  </div>

                  <div className="border-t border-border pt-2 text-caption text-text-secondary space-y-1">
                    <p>Oleh: {item.dibuat_oleh.nama_pengguna} ({item.dibuat_oleh.peran})</p>
                    {item.catatan && <p>Catatan: {item.catatan}</p>}
                  </div>
                </li>
                );
              })}
            </ul>

            {paginationMeta && (
              <nav
                aria-label="Navigasi halaman pergerakan stok"
                className="flex flex-col items-center justify-between gap-3 rounded-dialog border border-border bg-surface px-4 py-3 sm:flex-row"
              >
                <p className="text-caption text-text-secondary">
                  Halaman <span className="font-semibold text-text-primary">{paginationMeta.page}</span> dari{' '}
                  <span className="font-semibold text-text-primary">{paginationMeta.totalPages}</span> · Total{' '}
                  <span className="font-semibold text-text-primary">{paginationMeta.totalData}</span> catatan
                </p>

                <div className="flex w-full items-center justify-end gap-2 sm:w-auto">
                  <Button
                    type="button"
                    variant="secondary"
                    disabled={paginationMeta.page <= 1}
                    onClick={() => setCurrentPage((prev) => Math.max(1, prev - 1))}
                    className="flex-1 sm:flex-none"
                  >
                    Sebelumnya
                  </Button>
                  <Button
                    type="button"
                    variant="secondary"
                    disabled={paginationMeta.page >= paginationMeta.totalPages}
                    onClick={() => setCurrentPage((prev) => Math.min(paginationMeta.totalPages, prev + 1))}
                    className="flex-1 sm:flex-none"
                  >
                    Berikutnya
                  </Button>
                </div>
              </nav>
            )}
          </section>
        )}
      </div>

      <StockMovementModal
        isOpen={isMovementModalOpen}
        products={physicalProducts}
        isSubmitting={isSubmittingMovement}
        serverError={movementServerError}
        onClearServerError={() => setMovementServerError(null)}
        onClose={handleCloseMovementModal}
        onSubmit={handleMovementSubmit}
      />

      {isOwner && (
        <StockAdjustmentModal
          isOpen={isAdjustmentModalOpen}
          products={physicalProducts}
          isSubmitting={isSubmittingAdjustment}
          serverError={adjustmentServerError}
          onClearServerError={() => setAdjustmentServerError(null)}
          onClose={handleCloseAdjustmentModal}
          onSubmit={handleAdjustmentSubmit}
        />
      )}
    </ApplicationLayout>
  );
}
