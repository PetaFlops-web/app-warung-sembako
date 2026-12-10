import { useState } from 'react';
import {
  ArrowDownToLine,
  ArrowUpFromLine,
  CircleX,
  ClipboardPen,
  Package,
  SlidersHorizontal,
  TriangleAlert,
} from 'lucide-react';
import type { UserRole } from '../../components/layout/navigationItems';
import { Button } from '../../components/ui/Button';
import { DASHBOARD_DUMMY_DATA, type RestockStatus } from './dashboardDummyData';

// Props untuk halaman Dashboard OWNER dan KEEPER.
export interface DashboardPageProps {
  userRole: UserRole;
  userName: string;
}

// Konfigurasi teks dan label tombol yang berbeda antara OWNER dan KEEPER.
interface RoleDashboardConfig {
  desktopSubtitle: string;
  mobileSubtitle: string;
  primaryActionLabel: string;
  secondaryActionLabel: string;
  restockSectionActionLabel: string;
  restockRowActionLabel: string;
}

// Mengembalikan konfigurasi teks dan aksi dashboard sesuai peran pengguna.
function getRoleDashboardConfig(userRole: UserRole): RoleDashboardConfig {
  // Menyesuaikan salinan teks dan tombol operasional untuk OWNER.
  if (userRole === 'OWNER') {
    return {
      desktopSubtitle: 'Pantau persediaan dan siapkan restock dengan lebih terarah.',
      mobileSubtitle: 'Ringkasan stok dan restock hari ini.',
      primaryActionLabel: 'Catat stok',
      secondaryActionLabel: 'Sesuaikan stok',
      restockSectionActionLabel: 'Kelola produk',
      restockRowActionLabel: 'Catat stok',
    };
  }

  // Menyesuaikan salinan teks dan tombol operasional untuk KEEPER.
  return {
    desktopSubtitle: 'Pantau persediaan dan catat barang masuk atau keluar.',
    mobileSubtitle: 'Catat barang masuk dan keluar hari ini.',
    primaryActionLabel: 'Barang Masuk',
    secondaryActionLabel: 'Barang Keluar',
    restockSectionActionLabel: 'Lihat produk',
    restockRowActionLabel: 'Barang Masuk',
  };
}

// Mengembalikan label teks dan kelas warna semantic v2.0 untuk badge status stok.
function getStatusBadgeStyle(status: RestockStatus): {
  label: string;
  badgeClass: string;
  Icon: typeof CircleX;
} {
  // Menangani status stok habis dengan warna stock-out.
  if (status === 'OUT_OF_STOCK') {
    return {
      label: 'Habis',
      badgeClass: 'bg-stock-out-bg text-stock-out',
      Icon: CircleX,
    };
  }

  // Menangani status stok menipis dengan warna stock-low.
  return {
    label: 'Menipis',
    badgeClass: 'bg-stock-low-bg text-stock-low',
    Icon: TriangleAlert,
  };
}

// Halaman Dashboard untuk OWNER dan KEEPER menggunakan data simulasi lokal.
export function DashboardPage({ userRole, userName }: DashboardPageProps) {
  // State lokal untuk menampilkan umpan balik simulasi ketika tombol aksi ditekan.
  const [simulationFeedback, setSimulationFeedback] = useState<string | null>(null);

  const roleConfig = getRoleDashboardConfig(userRole);
  const { summary, totalAttentionCount, restockPreview, activityDateLabel, recentMovements } = DASHBOARD_DUMMY_DATA;

  // Mengurutkan daftar restock agar produk habis tampil lebih dahulu sebelum menipis.
  const sortedRestockItems = [...restockPreview].sort((a, b) => {
    if (a.status === b.status) {
      return 0;
    }

    return a.status === 'OUT_OF_STOCK' ? -1 : 1;
  });

  // Menampilkan umpan balik simulasi untuk aksi yang belum terhubung ke fitur operasional.
  const handleSimulatedAction = (message: string) => {
    setSimulationFeedback(message);
  };

  const PrimaryActionIcon = userRole === 'OWNER' ? ClipboardPen : ArrowDownToLine;
  const SecondaryActionIcon = userRole === 'OWNER' ? SlidersHorizontal : ArrowUpFromLine;

  return (
    <div className="space-y-4 md:space-y-6">
      <section aria-labelledby="dashboard-greeting" className="space-y-4">
        <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 id="dashboard-greeting" className="text-heading-page text-text-primary">
                Halo, {userName}.
              </h1>
              <span className="inline-flex items-center rounded-pill bg-primary-soft px-2.5 py-0.5 text-caption text-primary">
                DATA SIMULASI
              </span>
            </div>
            <p className="mt-1 hidden text-body text-text-secondary md:block">{roleConfig.desktopSubtitle}</p>
            <p className="mt-1 text-body text-text-secondary md:hidden">{roleConfig.mobileSubtitle}</p>
          </div>

          <div className="hidden items-center gap-3 md:flex">
            <Button
              type="button"
              variant="secondary"
              onClick={() =>
                handleSimulatedAction(
                  `Simulasi: aksi "${roleConfig.secondaryActionLabel}" belum terhubung ke fitur operasional atau backend.`
                )
              }
            >
              <SecondaryActionIcon className="h-5 w-5 shrink-0" aria-hidden="true" />
              <span>{roleConfig.secondaryActionLabel}</span>
            </Button>
            <Button
              type="button"
              variant="primary"
              onClick={() =>
                handleSimulatedAction(
                  `Simulasi: aksi "${roleConfig.primaryActionLabel}" belum terhubung ke fitur operasional atau backend.`
                )
              }
            >
              <PrimaryActionIcon className="h-5 w-5 shrink-0" aria-hidden="true" />
              <span>{roleConfig.primaryActionLabel}</span>
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 md:hidden">
          <Button
            type="button"
            variant="primary"
            fullWidth
            onClick={() =>
              handleSimulatedAction(
                `Simulasi: aksi "${roleConfig.primaryActionLabel}" belum terhubung ke fitur operasional atau backend.`
              )
            }
          >
            <PrimaryActionIcon className="h-5 w-5 shrink-0" aria-hidden="true" />
            <span>{roleConfig.primaryActionLabel}</span>
          </Button>
          <Button
            type="button"
            variant="secondary"
            fullWidth
            onClick={() =>
              handleSimulatedAction(
                `Simulasi: aksi "${roleConfig.secondaryActionLabel}" belum terhubung ke fitur operasional atau backend.`
              )
            }
          >
            <SecondaryActionIcon className="h-5 w-5 shrink-0" aria-hidden="true" />
            <span>{roleConfig.secondaryActionLabel}</span>
          </Button>
        </div>

        {simulationFeedback && (
          <div
            role="status"
            aria-live="polite"
            className="flex items-center justify-between gap-3 rounded-large border border-border bg-surface px-4 py-3 text-body text-text-primary"
          >
            <span>{simulationFeedback}</span>
            <button
              type="button"
              onClick={() => setSimulationFeedback(null)}
              className="shrink-0 text-caption font-semibold text-primary hover:underline cursor-pointer"
            >
              Tutup
            </button>
          </div>
        )}
      </section>

      <section aria-label="Ringkasan kondisi stok">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-dialog border border-border bg-surface p-4 md:p-5">
            <div className="flex items-center justify-between gap-2">
              <p className="text-label text-text-secondary">Total Produk</p>
              <Package className="h-5 w-5 text-text-muted" aria-hidden="true" />
            </div>
            <p className="mt-2 text-heading-page text-text-primary md:text-display">{summary.totalProducts}</p>
            <p className="mt-1 text-caption text-text-muted">Produk terdaftar</p>
          </div>

          <div className="rounded-dialog border border-border bg-surface p-4 md:p-5">
            <div className="flex items-center justify-between gap-2">
              <p className="text-label text-text-secondary">Stok Menipis</p>
              <TriangleAlert className="h-5 w-5 text-stock-low" aria-hidden="true" />
            </div>
            <p className="mt-2 text-heading-page text-stock-low md:text-display">{summary.lowStockCount}</p>
            <p className="mt-1 text-caption text-text-muted">Di bawah minimum</p>
          </div>

          <div className="rounded-dialog border border-border bg-surface p-4 md:p-5">
            <div className="flex items-center justify-between gap-2">
              <p className="text-label text-text-secondary">Stok Habis</p>
              <CircleX className="h-5 w-5 text-stock-out" aria-hidden="true" />
            </div>
            <p className="mt-2 text-heading-page text-stock-out md:text-display">{summary.outOfStockCount}</p>
            <p className="mt-1 text-caption text-text-muted">Perlu segera direstock</p>
          </div>
        </div>
      </section>

      <section aria-labelledby="restock-section-heading" className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 id="restock-section-heading" className="text-heading-section text-text-primary">
              Daftar Restock
            </h2>
            <p className="mt-0.5 text-caption text-text-secondary">
              {sortedRestockItems.length} dari {totalAttentionCount} produk yang perlu perhatian • stok habis
              didahulukan
            </p>
          </div>

          <Button
            type="button"
            variant="secondary"
            onClick={() =>
              handleSimulatedAction(`Simulasi: navigasi "${roleConfig.restockSectionActionLabel}" belum tersedia.`)
            }
          >
            {roleConfig.restockSectionActionLabel}
          </Button>
        </div>

        {sortedRestockItems.length === 0 ? (
          <div className="rounded-dialog border border-border bg-surface p-6 text-center">
            <p className="text-label text-text-primary">Belum ada produk yang perlu restock</p>
            <p className="mt-1 text-caption text-text-secondary">Semua stok berada di atas batas minimum.</p>
          </div>
        ) : (
          <>
            <div className="hidden overflow-x-auto rounded-dialog border border-border bg-surface md:block">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="border-b border-border text-caption text-text-secondary">
                    <th scope="col" className="px-6 py-3 font-medium">
                      Produk
                    </th>
                    <th scope="col" className="px-4 py-3 font-medium">
                      Stok saat ini
                    </th>
                    <th scope="col" className="px-4 py-3 font-medium">
                      Minimum
                    </th>
                    <th scope="col" className="px-4 py-3 font-medium">
                      Status
                    </th>
                    <th scope="col" className="px-6 py-3 text-right font-medium">
                      Tindakan
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {sortedRestockItems.map((item) => {
                    const badge = getStatusBadgeStyle(item.status);
                    const StatusIcon = badge.Icon;

                    return (
                      <tr key={item.id} className="h-table-row">
                        <td className="px-6 py-3">
                          <p className="text-body font-semibold text-text-primary">{item.name}</p>
                          <p className="text-caption text-text-muted">{item.code} · Simulasi</p>
                        </td>
                        <td className="px-4 py-3 text-body text-text-primary">
                          {item.stock} {item.unit}
                        </td>
                        <td className="px-4 py-3 text-body font-semibold text-text-primary">
                          {item.minStock} {item.unit}
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`inline-flex items-center gap-1.5 rounded-pill px-2.5 py-1 text-caption font-semibold ${badge.badgeClass}`}
                          >
                            <StatusIcon className="h-4 w-4 shrink-0" aria-hidden="true" />
                            <span>{badge.label}</span>
                          </span>
                        </td>
                        <td className="px-6 py-3 text-right">
                          <Button
                            type="button"
                            variant="secondary"
                            onClick={() =>
                              handleSimulatedAction(
                                `Simulasi: aksi "${roleConfig.restockRowActionLabel}" untuk ${item.name} belum mengubah data stok.`
                              )
                            }
                          >
                            {roleConfig.restockRowActionLabel}
                          </Button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <ul className="space-y-3 md:hidden">
              {sortedRestockItems.map((item) => {
                const badge = getStatusBadgeStyle(item.status);
                const StatusIcon = badge.Icon;

                return (
                  <li
                    key={item.id}
                    className="flex items-center justify-between gap-3 rounded-dialog border border-border bg-surface p-4"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-body font-semibold text-text-primary">{item.name}</p>
                      <p className="mt-0.5 text-caption text-text-secondary">
                        {item.stock} {item.unit} · Min. {item.minStock} {item.unit}
                      </p>
                    </div>

                    <span
                      className={`inline-flex shrink-0 items-center gap-1.5 rounded-pill px-2.5 py-1 text-caption font-semibold ${badge.badgeClass}`}
                    >
                      <StatusIcon className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>{badge.label}</span>
                    </span>
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </section>

      <section aria-labelledby="recent-movements-heading" className="space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="recent-movements-heading" className="text-heading-section text-text-primary">
            Pergerakan Stok Terbaru
          </h2>
          <p className="text-caption text-text-muted">Contoh aktivitas · {activityDateLabel}</p>
        </div>

        {recentMovements.length === 0 ? (
          <div className="rounded-dialog border border-border bg-surface p-6 text-center">
            <p className="text-label text-text-primary">Belum ada aktivitas stok</p>
            <p className="mt-1 text-caption text-text-secondary">
              Barang masuk dan barang keluar yang dicatat akan muncul di sini.
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-border rounded-dialog border border-border bg-surface">
            {recentMovements.map((movement) => {
              // Memformat tanda perubahan stok dan label jenis pergerakan.
              const isIncoming = movement.type === 'IN';
              const quantityText = `${isIncoming ? '+' : '-'}${movement.quantity} ${movement.unit}`;
              const typeLabel = isIncoming ? 'Barang masuk' : 'Barang keluar';
              const MovementIcon = isIncoming ? ArrowDownToLine : ArrowUpFromLine;

              return (
                <li key={movement.id} className="flex items-center justify-between gap-4 px-4 py-3.5 md:px-6 md:py-4">
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-control bg-surface-subtle text-text-secondary">
                      <MovementIcon className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-body font-semibold text-text-primary">{movement.productName}</p>
                      <p className="mt-0.5 text-caption text-text-secondary">
                        {typeLabel} · {movement.timeLabel} · {movement.note}
                      </p>
                    </div>
                  </div>

                  <span className="shrink-0 text-body font-semibold text-text-primary">{quantityText}</span>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
