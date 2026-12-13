import { useMemo, useState } from 'react';
import { ArrowLeftRight, SlidersHorizontal, X } from 'lucide-react';
import { ApplicationLayout } from '../../components/layout/ApplicationLayout';
import { NAVIGATION_ITEMS, type NavigationKey } from '../../components/layout/navigationItems';
import { Button } from '../../components/ui/Button';
import { SelectField } from '../../components/ui/SelectField';
import { TextField } from '../../components/ui/TextField';
import type { UserRole } from '../../types/auth';
import type { ProductItem } from '../../types/product';
import type { StockMovementRecord, StockMovementType } from '../../types/stock';
import {
  getInitialFisikProducts,
  MOVEMENT_CONTRACT_MAP,
  MOVEMENT_TYPE_LABELS,
  STOCK_MOVEMENTS_DUMMY_DATA,
} from '../../data/mock/stock';
import { computeStockStatus, formatStockQuantity } from '../../utils/stock';
import { StockAdjustmentModal } from './components/StockAdjustmentModal';
import { StockMovementModal } from './components/StockMovementModal';

export type StockMovementUiState = 'ready' | 'loading' | 'error';

export interface StockMovementPageProps {
  userRole: UserRole;
  userName: string;
  initialState?: StockMovementUiState;
  initialEmpty?: boolean;
  onNavSelect?: (key: NavigationKey) => void;
}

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
  initialState = 'ready',
  initialEmpty = false,
  onNavSelect,
}: StockMovementPageProps) {
  const [products, setProducts] = useState<ProductItem[]>(() => getInitialFisikProducts());
  const [movements, setMovements] = useState<readonly StockMovementRecord[]>(() =>
    initialEmpty ? [] : STOCK_MOVEMENTS_DUMMY_DATA
  );
  const [uiState, setUiState] = useState<StockMovementUiState>(initialState);
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);

  // Filter state
  const [typeFilter, setTypeFilter] = useState<string>('ALL');
  const [productFilter, setProductFilter] = useState<string>('ALL');
  const [fromDate, setFromDate] = useState<string>('');
  const [toDate, setToDate] = useState<string>('');

  // Modal state
  const [isMovementModalOpen, setIsMovementModalOpen] = useState(false);
  const [isAdjustmentModalOpen, setIsAdjustmentModalOpen] = useState(false);

  const isOwner = userRole === 'OWNER';

  const filteredMovements = useMemo(() => {
    return movements.filter((item) => {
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
  }, [movements, typeFilter, productFilter, fromDate, toDate]);

  const handleOpenAdjustmentModal = () => {
    if (!isOwner) return;
    setIsAdjustmentModalOpen(true);
  };

  const handleMovementSubmit = (payload: {
    productId: string;
    type: 'IN' | 'OUT';
    quantity: number;
    note: string | null;
  }): string | null => {
    const targetProduct = products.find((item) => item.id === payload.productId);
    if (!targetProduct || targetProduct.jenis_persediaan !== 'fisik') {
      return 'Produk non-fisik tidak melacak persediaan stok.';
    }

    if (payload.type === 'OUT' && payload.quantity > targetProduct.jumlah_stok) {
      return `Stok tidak mencukupi untuk pergerakan keluar. Stok tersedia: ${formatStockQuantity(targetProduct.jumlah_stok)} ${targetProduct.satuan}.`;
    }

    const stockBefore = targetProduct.jumlah_stok;
    const stockAfter = payload.type === 'IN' ? stockBefore + payload.quantity : stockBefore - payload.quantity;
    const nextStatus = computeStockStatus(stockAfter, targetProduct.stok_minimum, 'fisik');

    setProducts((prev) =>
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

    setMovements((prev) => [newRecord, ...prev]);
    setIsMovementModalOpen(false);
    setFeedbackMessage(
      `Simulasi: pergerakan ${MOVEMENT_TYPE_LABELS[payload.type]} untuk "${targetProduct.nama}" (${formatStockQuantity(stockBefore)} → ${formatStockQuantity(stockAfter)} ${targetProduct.satuan}) dicatat lokal (belum terhubung ke backend).`
    );

    return null;
  };

  const handleAdjustmentSubmit = (payload: {
    productId: string;
    newStock: number;
    reason: string;
  }) => {
    if (!isOwner) return;

    const targetProduct = products.find((item) => item.id === payload.productId);
    if (!targetProduct || targetProduct.jenis_persediaan !== 'fisik') {
      return;
    }

    const stockBefore = targetProduct.jumlah_stok;
    const stockAfter = payload.newStock;
    const diffQuantity = Math.abs(stockAfter - stockBefore);
    const nextStatus = computeStockStatus(stockAfter, targetProduct.stok_minimum, 'fisik');

    setProducts((prev) =>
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

    setMovements((prev) => [newRecord, ...prev]);
    setIsAdjustmentModalOpen(false);
    setFeedbackMessage(
      `Simulasi: penyesuaian stok "${targetProduct.nama}" (${formatStockQuantity(stockBefore)} → ${formatStockQuantity(stockAfter)} ${targetProduct.satuan}) dicatat lokal (belum terhubung ke backend).`
    );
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
              <h1 id="stock-page-title" className="text-heading-1 text-text-primary">
                Pergerakan Stok
              </h1>
              <p className="mt-1 text-body text-text-secondary">
                Catat barang masuk, barang keluar, dan pantau riwayat perubahan stok produk fisik.
              </p>
            </div>

            <div className="flex flex-col gap-2 sm:flex-row md:shrink-0">
              {isOwner && (
                <Button type="button" variant="secondary" onClick={handleOpenAdjustmentModal} className="w-full sm:w-auto">
                  <span className="inline-flex items-center gap-2">
                    <SlidersHorizontal className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>Sesuaikan Stok</span>
                  </span>
                </Button>
              )}
              <Button
                type="button"
                variant="primary"
                onClick={() => setIsMovementModalOpen(true)}
                className="w-full sm:w-auto"
              >
                <span className="inline-flex items-center gap-2">
                  <ArrowLeftRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Catat Stok</span>
                </span>
              </Button>
            </div>
          </div>

          <div className="rounded-control border border-border bg-primary-soft/60 px-3.5 py-2.5 text-caption text-text-primary">
            <span className="font-semibold text-primary">DATA SIMULASI</span>
            <span className="mx-2 text-text-secondary" aria-hidden="true">
              ·
            </span>
            <span className="text-text-secondary">
              Riwayat dan perubahan stok bersifat simulasi lokal dan belum terhubung ke backend.
            </span>
          </div>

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
        </section>

        <section
          aria-label="Filter riwayat pergerakan stok"
          className="rounded-dialog border border-border bg-surface p-4 md:p-5"
        >
          <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
            <SelectField
              id="filter-movement-type"
              name="jenis_pergerakan"
              label="Jenis Pergerakan"
              value={typeFilter}
              onChange={(event) => setTypeFilter(event.target.value)}
              options={[
                { value: 'ALL', label: 'Semua Jenis' },
                { value: 'IN', label: 'Masuk' },
                { value: 'OUT', label: 'Keluar' },
                { value: 'ADJUSTMENT', label: 'Penyesuaian' },
                { value: 'INITIAL', label: 'Stok Awal' },
              ]}
            />

            <SelectField
              id="filter-movement-product"
              name="id_produk"
              label="Produk"
              value={productFilter}
              onChange={(event) => setProductFilter(event.target.value)}
              options={[
                { value: 'ALL', label: 'Semua Produk' },
                ...products.map((item) => ({ value: item.id, label: item.nama })),
              ]}
            />

            <TextField
              id="filter-from-date"
              name="from"
              type="date"
              label="Dari Tanggal"
              value={fromDate}
              onChange={(event) => setFromDate(event.target.value)}
            />

            <TextField
              id="filter-to-date"
              name="to"
              type="date"
              label="Sampai Tanggal"
              value={toDate}
              onChange={(event) => setToDate(event.target.value)}
            />
          </div>
        </section>

        {uiState === 'loading' ? (
          <section
            aria-label="Memuat riwayat pergerakan stok"
            className="rounded-dialog border border-border bg-surface px-6 py-12 text-center"
          >
            <p className="text-body font-semibold text-text-primary">Memuat riwayat pergerakan stok…</p>
            <p className="mt-1 text-caption text-text-secondary">Menyiapkan data simulasi pergerakan stok.</p>
          </section>
        ) : uiState === 'error' ? (
          <section
            aria-label="Gagal memuat riwayat pergerakan stok"
            className="rounded-dialog border border-border bg-surface px-6 py-12 text-center"
          >
            <h2 className="text-heading-3 text-text-primary">Riwayat gagal dimuat</h2>
            <p className="mt-1 text-body text-text-secondary">Terjadi kendala saat menyiapkan data simulasi.</p>
            <div className="mt-5">
              <Button type="button" variant="secondary" onClick={() => setUiState('ready')}>
                Coba Lagi
              </Button>
            </div>
          </section>
        ) : filteredMovements.length === 0 ? (
          <section
            aria-label="Riwayat pergerakan stok kosong"
            className="rounded-dialog border border-border bg-surface px-6 py-12 text-center"
          >
            <h2 className="text-heading-3 text-text-primary">Belum ada riwayat pergerakan stok</h2>
            <p className="mt-1 text-body text-text-secondary">
              Belum ada transaksi yang sesuai dengan filter atau belum ada pergerakan stok tercatat.
            </p>
          </section>
        ) : (
          <section aria-label="Daftar riwayat pergerakan stok">
            <div className="hidden overflow-x-auto rounded-dialog border border-border bg-surface md:block">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="border-b border-border bg-surface-subtle text-caption font-semibold text-text-secondary">
                    <th scope="col" className="px-4 py-3">
                      Waktu
                    </th>
                    <th scope="col" className="px-4 py-3">
                      Produk
                    </th>
                    <th scope="col" className="px-4 py-3">
                      Jenis
                    </th>
                    <th scope="col" className="px-4 py-3">
                      Jumlah
                    </th>
                    <th scope="col" className="px-4 py-3">
                      Stok Sebelum → Sesudah
                    </th>
                    <th scope="col" className="px-4 py-3">
                      Catatan
                    </th>
                    <th scope="col" className="px-4 py-3">
                      Pencatat
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border text-body text-text-primary">
                  {filteredMovements.map((item) => (
                    <tr key={item.id} className="h-table-row">
                      <td className="px-4 py-3 text-caption text-text-secondary">
                        {formatMovementDate(item.dibuat_pada)}
                      </td>
                      <td className="px-4 py-3 font-semibold">{item.produk.nama}</td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex items-center rounded-control border px-2.5 py-0.5 text-caption font-semibold ${getMovementBadgeClass(item.tipe)}`}
                        >
                          {MOVEMENT_TYPE_LABELS[item.tipe]}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        {formatStockQuantity(item.jumlah)} {item.produk.satuan}
                      </td>
                      <td className="px-4 py-3">
                        {formatStockQuantity(item.jumlah_sebelum)} → {formatStockQuantity(item.jumlah_sesudah)}{' '}
                        {item.produk.satuan}
                      </td>
                      <td className="px-4 py-3 text-text-secondary">{item.catatan ?? '—'}</td>
                      <td className="px-4 py-3 text-caption text-text-secondary">
                        {item.dibuat_oleh.nama_pengguna} ({item.dibuat_oleh.peran})
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <ul className="space-y-3 md:hidden">
              {filteredMovements.map((item) => (
                <li key={item.id} className="rounded-dialog border border-border bg-surface p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h2 className="truncate text-body-large font-semibold text-text-primary">{item.produk.nama}</h2>
                      <p className="text-caption text-text-secondary">{formatMovementDate(item.dibuat_pada)}</p>
                    </div>
                    <span
                      className={`inline-flex shrink-0 items-center rounded-control border px-2.5 py-0.5 text-caption font-semibold ${getMovementBadgeClass(item.tipe)}`}
                    >
                      {MOVEMENT_TYPE_LABELS[item.tipe]}
                    </span>
                  </div>

                  <dl className="mt-3 grid grid-cols-2 gap-2 border-t border-border pt-3 text-caption">
                    <div>
                      <dt className="text-text-secondary">Jumlah</dt>
                      <dd className="mt-0.5 font-semibold text-text-primary">
                        {formatStockQuantity(item.jumlah)} {item.produk.satuan}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-text-secondary">Stok Sebelum → Sesudah</dt>
                      <dd className="mt-0.5 font-semibold text-text-primary">
                        {formatStockQuantity(item.jumlah_sebelum)} → {formatStockQuantity(item.jumlah_sesudah)}{' '}
                        {item.produk.satuan}
                      </dd>
                    </div>
                  </dl>

                  {item.catatan && <p className="mt-2 text-caption text-text-secondary">Catatan: {item.catatan}</p>}
                  <p className="mt-1 text-caption text-text-secondary">
                    Dicatat oleh {item.dibuat_oleh.nama_pengguna} ({item.dibuat_oleh.peran})
                  </p>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>

      <StockMovementModal
        isOpen={isMovementModalOpen}
        products={products}
        onClose={() => setIsMovementModalOpen(false)}
        onSubmit={handleMovementSubmit}
      />

      {isOwner && (
        <StockAdjustmentModal
          isOpen={isAdjustmentModalOpen}
          products={products}
          onClose={() => setIsAdjustmentModalOpen(false)}
          onSubmit={handleAdjustmentSubmit}
        />
      )}
    </ApplicationLayout>
  );
}

