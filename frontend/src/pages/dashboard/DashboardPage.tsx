import { useState } from "react";
import { useNavigate } from "react-router-dom";
import useSWR from "swr";
import {
  ArrowDownToLine,
  ArrowUpFromLine,
  CircleX,
  ClipboardPen,
  Package,
  SlidersHorizontal,
  TriangleAlert,
} from "lucide-react";
import { normalizeApiError } from "../../api/client";
import { Button } from "../../components/ui/Button";
import { DASHBOARD_DUMMY_DATA, type RestockStatus } from "../../data/mock/dashboard";
import { getRestockList } from "../../services/restock.service";
import { getStockMovements, getStockSummary } from "../../services/stock.service";
import type { UserRole } from "../../types/auth";
import type { StockMovementRecord } from "../../types/stock";
import { formatStockQuantity } from "../../utils/stock";

// Props untuk halaman Dashboard OWNER dan KEEPER.
export interface DashboardPageProps {
  userRole: UserRole;
  userName: string;
  isPreviewMode?: boolean;
}

const DASHBOARD_PREVIEW_PARAMS = { halaman: 1, limit: 5 } as const;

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
  if (userRole === "OWNER") {
    return {
      desktopSubtitle: "Pantau persediaan dan siapkan restock dengan lebih terarah.",
      mobileSubtitle: "Ringkasan stok dan restock hari ini.",
      primaryActionLabel: "Catat stok",
      secondaryActionLabel: "Sesuaikan stok",
      restockSectionActionLabel: "Selengkapnya",
      restockRowActionLabel: "Catat stok",
    };
  }

  return {
    desktopSubtitle: "Pantau persediaan dan catat barang masuk atau keluar.",
    mobileSubtitle: "Catat barang masuk dan keluar hari ini.",
    primaryActionLabel: "Barang Masuk",
    secondaryActionLabel: "Barang Keluar",
    restockSectionActionLabel: "Lihat produk",
    restockRowActionLabel: "Barang Masuk",
  };
}

// Mengembalikan label teks dan kelas warna semantic v2.0 untuk badge status stok.
function getStatusBadgeStyle(status: RestockStatus): {
  label: string;
  badgeClass: string;
  Icon: typeof CircleX;
} {
  if (status === "OUT_OF_STOCK") {
    return {
      label: "Habis",
      badgeClass: "bg-stock-out-bg text-stock-out",
      Icon: CircleX,
    };
  }

  return {
    label: "Menipis",
    badgeClass: "bg-stock-low-bg text-stock-low",
    Icon: TriangleAlert,
  };
}

// Memformat timestamp ISO pergerakan stok menjadi tanggal dan waktu singkat Indonesia.
function formatMovementTime(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return isoString;
  }

  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

// Mengembalikan label jenis pergerakan, ikon, dan teks kuantitas yang akurat untuk 4 tipe pergerakan.
function formatMovementPresentation(movement: StockMovementRecord): {
  typeLabel: string;
  quantityText: string;
  Icon: typeof ArrowDownToLine;
} {
  const unit = movement.produk.satuan;

  switch (movement.tipe) {
    case "IN":
      return {
        typeLabel: "Barang masuk",
        quantityText: `+${formatStockQuantity(movement.jumlah)} ${unit}`,
        Icon: ArrowDownToLine,
      };
    case "OUT":
      return {
        typeLabel: "Barang keluar",
        quantityText: `-${formatStockQuantity(movement.jumlah)} ${unit}`,
        Icon: ArrowUpFromLine,
      };
    case "ADJUSTMENT":
      return {
        typeLabel: "Penyesuaian",
        quantityText: `${formatStockQuantity(movement.jumlah_sebelum)} → ${formatStockQuantity(movement.jumlah_sesudah)} ${unit}`,
        Icon: SlidersHorizontal,
      };
    case "INITIAL":
    default:
      return {
        typeLabel: "Stok awal",
        quantityText: `${formatStockQuantity(movement.jumlah_sesudah)} ${unit}`,
        Icon: Package,
      };
  }
}

// Halaman Dashboard untuk OWNER dan KEEPER yang terhubung ke backend melalui SWR.
export function DashboardPage({ userRole, userName, isPreviewMode = false }: DashboardPageProps) {
  const navigate = useNavigate();
  const [simulationFeedback, setSimulationFeedback] = useState<string | null>(null);

  const roleConfig = getRoleDashboardConfig(userRole);

  // Mengambil 3 sumber data Dashboard secara independen agar kegagalan parsial tidak memblokir bagian lain.
  const {
    data: summaryData,
    error: summaryError,
    isLoading: isSummaryLoading,
    mutate: mutateSummary,
  } = useSWR(!isPreviewMode ? (["stock-summary", userRole] as const) : null, () => getStockSummary());

  const {
    data: restockData,
    error: restockError,
    isLoading: isRestockLoading,
    mutate: mutateRestock,
  } = useSWR(
    !isPreviewMode ? (["restock-list", userRole, DASHBOARD_PREVIEW_PARAMS] as const) : null,
    ([, , params]) => getRestockList(params),
  );

  const {
    data: movementsData,
    error: movementsError,
    isLoading: isMovementsLoading,
    mutate: mutateMovements,
  } = useSWR(
    !isPreviewMode ? (["stock-movements", userRole, DASHBOARD_PREVIEW_PARAMS] as const) : null,
    ([, , params]) => getStockMovements(params),
  );

  const handleSimulatedAction = (message: string) => {
    setSimulationFeedback(message);
  };

  const handlePrimaryAction = () => {
    if (isPreviewMode) {
      handleSimulatedAction(
        `Simulasi: aksi "${roleConfig.primaryActionLabel}" belum terhubung ke fitur operasional atau backend.`,
      );
      return;
    }
    navigate("/stock");
  };

  const handleSecondaryAction = () => {
    if (isPreviewMode) {
      handleSimulatedAction(
        `Simulasi: aksi "${roleConfig.secondaryActionLabel}" belum terhubung ke fitur operasional atau backend.`,
      );
      return;
    }
    navigate("/stock");
  };

  const handleRestockSectionAction = () => {
    if (isPreviewMode) {
      handleSimulatedAction(`Simulasi: navigasi "${roleConfig.restockSectionActionLabel}" belum tersedia.`);
      return;
    }
    navigate(userRole === "OWNER" ? "/restock" : "/products");
  };

  const handleRestockRowAction = (productName: string) => {
    if (isPreviewMode) {
      handleSimulatedAction(
        `Simulasi: aksi "${roleConfig.restockRowActionLabel}" untuk ${productName} belum mengubah data stok.`,
      );
      return;
    }
    navigate("/stock");
  };

  const PrimaryActionIcon = userRole === "OWNER" ? ClipboardPen : ArrowDownToLine;
  const SecondaryActionIcon = userRole === "OWNER" ? SlidersHorizontal : ArrowUpFromLine;

  // Data preview untuk mode DEV (?preview=dashboard).
  const previewSortedRestock = [...DASHBOARD_DUMMY_DATA.restockPreview].sort((a, b) => {
    if (a.status === b.status) return 0;
    return a.status === "OUT_OF_STOCK" ? -1 : 1;
  });

  const restockItems = isPreviewMode
    ? previewSortedRestock.map((item) => ({
        id: item.id,
        name: item.name,
        subtitle: `${item.code} · Simulasi`,
        stock: item.stock,
        minStock: item.minStock,
        unit: item.unit,
        status: item.status,
      }))
    : (restockData?.items ?? []).map((item) => ({
        id: item.id_produk,
        name: item.nama,
        subtitle: item.kategori.nama,
        stock: item.jumlah_stok,
        minStock: item.stok_minimum,
        unit: item.satuan,
        status: item.status_stok_kode,
      }));

  const restockAttentionTotal = isPreviewMode
    ? DASHBOARD_DUMMY_DATA.totalAttentionCount
    : (restockData?.meta.totalData ?? 0);

  return (
    <div className="space-y-4 md:space-y-6">
      <section aria-labelledby="dashboard-greeting" className="space-y-4">
        <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 id="dashboard-greeting" className="text-heading-page text-text-primary">
                Halo, {userName}.
              </h1>
              {isPreviewMode && (
                <span className="inline-flex items-center rounded-pill bg-primary-soft px-2.5 py-0.5 text-caption text-primary">
                  DATA SIMULASI
                </span>
              )}
            </div>
            <p className="mt-1 hidden text-body text-text-secondary md:block">{roleConfig.desktopSubtitle}</p>
            <p className="mt-1 text-body text-text-secondary md:hidden">{roleConfig.mobileSubtitle}</p>
          </div>

          <div className="hidden items-center gap-3 md:flex">
            <Button type="button" variant="secondary" onClick={handleSecondaryAction}>
              <SecondaryActionIcon className="h-5 w-5 shrink-0" aria-hidden="true" />
              <span>{roleConfig.secondaryActionLabel}</span>
            </Button>
            <Button type="button" variant="primary" onClick={handlePrimaryAction}>
              <PrimaryActionIcon className="h-5 w-5 shrink-0" aria-hidden="true" />
              <span>{roleConfig.primaryActionLabel}</span>
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 md:hidden">
          <Button type="button" variant="primary" fullWidth onClick={handlePrimaryAction}>
            <PrimaryActionIcon className="h-5 w-5 shrink-0" aria-hidden="true" />
            <span>{roleConfig.primaryActionLabel}</span>
          </Button>
          <Button type="button" variant="secondary" fullWidth onClick={handleSecondaryAction}>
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
        {!isPreviewMode && isSummaryLoading && !summaryData ? (
          <div
            role="status"
            aria-live="polite"
            className="rounded-dialog border border-border bg-surface p-6 text-center text-body text-text-secondary"
          >
            Memuat ringkasan kondisi stok…
          </div>
        ) : !isPreviewMode && summaryError && !summaryData ? (
          <div
            role="alert"
            className="flex flex-col items-center justify-between gap-3 rounded-dialog border border-feedback-danger/30 bg-feedback-danger-bg p-5 sm:flex-row"
          >
            <p className="text-body text-feedback-danger">{normalizeApiError(summaryError).message}</p>
            <Button type="button" variant="secondary" onClick={() => void mutateSummary()}>
              Coba Lagi
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="rounded-dialog border border-border bg-surface p-4 md:p-5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-label text-text-secondary">Total Produk</p>
                <Package className="h-5 w-5 text-text-muted" aria-hidden="true" />
              </div>
              <p className="mt-2 text-heading-page text-text-primary md:text-display">
                {isPreviewMode ? DASHBOARD_DUMMY_DATA.summary.totalProducts : (summaryData?.total_produk ?? "—")}
              </p>
              <p className="mt-1 text-caption text-text-muted">Produk terdaftar</p>
            </div>

            <div className="rounded-dialog border border-border bg-surface p-4 md:p-5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-label text-text-secondary">Stok Menipis</p>
                <TriangleAlert className="h-5 w-5 text-stock-low" aria-hidden="true" />
              </div>
              <p className="mt-2 text-heading-page text-stock-low md:text-display">
                {isPreviewMode ? DASHBOARD_DUMMY_DATA.summary.lowStockCount : (summaryData?.jumlah_stok_rendah ?? "—")}
              </p>
              <p className="mt-1 text-caption text-text-muted">Di bawah minimum</p>
            </div>

            <div className="rounded-dialog border border-border bg-surface p-4 md:p-5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-label text-text-secondary">Stok Habis</p>
                <CircleX className="h-5 w-5 text-stock-out" aria-hidden="true" />
              </div>
              <p className="mt-2 text-heading-page text-stock-out md:text-display">
                {isPreviewMode ? DASHBOARD_DUMMY_DATA.summary.outOfStockCount : (summaryData?.jumlah_stok_habis ?? "—")}
              </p>
              <p className="mt-1 text-caption text-text-muted">Perlu segera direstock</p>
            </div>
          </div>
        )}
      </section>

      <section aria-labelledby="restock-section-heading" className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 id="restock-section-heading" className="text-heading-section text-text-primary">
              Daftar Restock
            </h2>
            <p className="mt-0.5 text-caption text-text-secondary">
              {!isPreviewMode && isRestockLoading && !restockData
                ? "Memuat daftar restock…"
                : `${restockItems.length} dari ${restockAttentionTotal} produk yang perlu perhatian • stok habis didahulukan`}
            </p>
          </div>

          <Button type="button" variant="secondary" onClick={handleRestockSectionAction}>
            {roleConfig.restockSectionActionLabel}
          </Button>
        </div>

        {!isPreviewMode && isRestockLoading && !restockData ? (
          <div
            role="status"
            aria-live="polite"
            className="rounded-dialog border border-border bg-surface p-6 text-center text-body text-text-secondary"
          >
            Memuat preview daftar restock…
          </div>
        ) : !isPreviewMode && restockError && !restockData ? (
          <div
            role="alert"
            className="flex flex-col items-center justify-between gap-3 rounded-dialog border border-feedback-danger/30 bg-feedback-danger-bg p-5 sm:flex-row"
          >
            <p className="text-body text-feedback-danger">{normalizeApiError(restockError).message}</p>
            <Button type="button" variant="secondary" onClick={() => void mutateRestock()}>
              Coba Lagi
            </Button>
          </div>
        ) : restockItems.length === 0 ? (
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
                    <th scope="col" className="w-12 px-4 py-3 font-medium">
                      No.
                    </th>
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
                  {restockItems.map((item, index) => {
                    const badge = getStatusBadgeStyle(item.status);
                    const StatusIcon = badge.Icon;

                    return (
                      <tr key={item.id} className="h-table-row">
                        <td className="w-12 px-4 py-3 text-body text-text-muted tabular-nums">
                          {index + 1}
                        </td>
                        <td className="px-6 py-3">
                          <p className="text-body font-semibold text-text-primary">{item.name}</p>
                          <p className="text-caption text-text-muted">{item.subtitle}</p>
                        </td>
                        <td className="px-4 py-3 text-body text-text-primary">
                          {formatStockQuantity(item.stock)} {item.unit}
                        </td>
                        <td className="px-4 py-3 text-body font-semibold text-text-primary">
                          {formatStockQuantity(item.minStock)} {item.unit}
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
                          <Button type="button" variant="secondary" onClick={() => handleRestockRowAction(item.name)}>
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
              {restockItems.map((item, index) => {
                const badge = getStatusBadgeStyle(item.status);
                const StatusIcon = badge.Icon;

                return (
                  <li
                    key={item.id}
                    className="flex items-center justify-between gap-3 rounded-dialog border border-border bg-surface p-4"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-body font-semibold text-text-primary">
                        <span className="mr-1.5 text-caption font-normal text-text-muted tabular-nums">
                          #{index + 1}
                        </span>
                        {item.name}
                      </p>
                      <p className="mt-0.5 text-caption text-text-secondary">
                        {formatStockQuantity(item.stock)} {item.unit} · Min. {formatStockQuantity(item.minStock)}{" "}
                        {item.unit}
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
          <p className="text-caption text-text-muted">
            {isPreviewMode
              ? `Contoh aktivitas · ${DASHBOARD_DUMMY_DATA.activityDateLabel}`
              : "5 aktivitas terbaru"}
          </p>
        </div>

        {!isPreviewMode && isMovementsLoading && !movementsData ? (
          <div
            role="status"
            aria-live="polite"
            className="rounded-dialog border border-border bg-surface p-6 text-center text-body text-text-secondary"
          >
            Memuat pergerakan stok terbaru…
          </div>
        ) : !isPreviewMode && movementsError && !movementsData ? (
          <div
            role="alert"
            className="flex flex-col items-center justify-between gap-3 rounded-dialog border border-feedback-danger/30 bg-feedback-danger-bg p-5 sm:flex-row"
          >
            <p className="text-body text-feedback-danger">{normalizeApiError(movementsError).message}</p>
            <Button type="button" variant="secondary" onClick={() => void mutateMovements()}>
              Coba Lagi
            </Button>
          </div>
        ) : isPreviewMode ? (
          DASHBOARD_DUMMY_DATA.recentMovements.length === 0 ? (
            <div className="rounded-dialog border border-border bg-surface p-6 text-center">
              <p className="text-label text-text-primary">Belum ada aktivitas stok</p>
              <p className="mt-1 text-caption text-text-secondary">
                Barang masuk dan barang keluar yang dicatat akan muncul di sini.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-border rounded-dialog border border-border bg-surface">
              {DASHBOARD_DUMMY_DATA.recentMovements.map((movement) => {
                const isIncoming = movement.type === "IN";
                const quantityText = `${isIncoming ? "+" : "-"}${movement.quantity} ${movement.unit}`;
                const typeLabel = isIncoming ? "Barang masuk" : "Barang keluar";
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
          )
        ) : (movementsData?.items ?? []).length === 0 ? (
          <div className="rounded-dialog border border-border bg-surface p-6 text-center">
            <p className="text-label text-text-primary">Belum ada aktivitas stok</p>
            <p className="mt-1 text-caption text-text-secondary">
              Barang masuk dan barang keluar yang dicatat akan muncul di sini.
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-border rounded-dialog border border-border bg-surface">
            {(movementsData?.items ?? []).map((movement) => {
              const { typeLabel, quantityText, Icon: MovementIcon } = formatMovementPresentation(movement);
              const notePart = movement.catatan ? ` · ${movement.catatan}` : "";

              return (
                <li key={movement.id} className="flex items-center justify-between gap-4 px-4 py-3.5 md:px-6 md:py-4">
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-control bg-surface-subtle text-text-secondary">
                      <MovementIcon className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-body font-semibold text-text-primary">{movement.produk.nama}</p>
                      <p className="mt-0.5 text-caption text-text-secondary">
                        {typeLabel} · {formatMovementTime(movement.dibuat_pada)} · {movement.dibuat_oleh.nama_pengguna}
                        {notePart}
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
