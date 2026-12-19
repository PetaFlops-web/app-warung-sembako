import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import useSWR from 'swr';
import {
  Activity,
  Bot,
  ChevronDown,
  ChevronUp,
  Cpu,
  RefreshCw,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { normalizeApiError } from '../../api/client';
import { ApplicationLayout } from '../../components/layout/ApplicationLayout';
import { NAVIGATION_ITEMS, type NavigationKey } from '../../components/layout/navigationItems';
import { Button } from '../../components/ui/Button';
import { SelectField } from '../../components/ui/SelectField';
import { ML_STATUS_DUMMY, STOCK_RISK_DUMMY } from '../../data/mock/analytics';
import { CATEGORIES_DUMMY_PAYLOAD } from '../../data/mock/categories';
import { getMlStatus, getStockRiskAnalysis } from '../../services/analytics.service';
import { getCategories } from '../../services/category.service';
import type {
  ProductRiskStatus,
  ProductStockRiskItem,
  StockRiskQueryParams,
} from '../../types/analytics';
import type { UserRole } from '../../types/auth';
import {
  formatStockDifference,
  formatStockRatioPercent,
  getRiskBadgePresentation,
} from '../../utils/risk';
import { formatStockQuantity } from '../../utils/stock';

export type StockRiskUiState = 'ready' | 'loading' | 'error';

export interface StockRiskPageProps {
  userRole: UserRole;
  userName: string;
  initialState?: StockRiskUiState;
  initialEmpty?: boolean;
  onNavSelect?: (key: NavigationKey) => void;
}

type RiskFilterValue = 'ALL' | ProductRiskStatus;

const CATEGORY_DROPDOWN_PARAMS = { halaman: 1, limit: 100 } as const;

const RISK_FILTER_OPTIONS: readonly { value: RiskFilterValue; label: string }[] = [
  { value: 'ALL', label: 'Semua Kondisi' },
  { value: 'Kritis', label: 'Kritis' },
  { value: 'Waspada', label: 'Waspada' },
  { value: 'Aman', label: 'Aman' },
  { value: 'Belum Dikonfigurasi', label: 'Belum Diatur' },
  { value: 'Tidak Berlaku', label: 'Non-Fisik' },
];

// Memformat timestamp ISO analisis menjadi waktu lokal Indonesia.
function formatAnalysisTime(isoString: string | null | undefined): string {
  if (!isoString) {
    return '—';
  }
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return isoString;
  }
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

// Menyusun pertanyaan awal ke Asisten AI untuk membahas kondisi stok satu produk.
function buildProductAiPrompt(item: ProductStockRiskItem): string {
  return `Tolong jelaskan kondisi stok produk "${item.nama}" (status risiko ${item.risk_category}, stok ${formatStockQuantity(item.jumlah_stok)} ${item.satuan}, batas minimum ${formatStockQuantity(item.stok_minimum)} ${item.satuan}). Apa langkah yang sebaiknya dilakukan?`;
}

// Halaman Analisis Risiko Stok berbasis ML Clustering (K-Means) untuk OWNER dan KEEPER.
export function StockRiskPage({
  userRole,
  userName,
  initialState,
  initialEmpty,
  onNavSelect,
}: StockRiskPageProps) {
  const navigate = useNavigate();
  const isPreviewMode = initialState !== undefined || initialEmpty !== undefined;

  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [riskFilter, setRiskFilter] = useState<RiskFilterValue>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [showLimitations, setShowLimitations] = useState<boolean>(false);
  const [navNotice, setNavNotice] = useState<string | null>(null);

  const { data: categoriesData } = useSWR(
    !isPreviewMode ? (['categories', CATEGORY_DROPDOWN_PARAMS] as const) : null,
    () => getCategories(CATEGORY_DROPDOWN_PARAMS),
  );

  const {
    data: mlStatusData,
    error: mlStatusError,
    isLoading: isMlStatusLoading,
    mutate: mutateMlStatus,
  } = useSWR(!isPreviewMode ? (['analytics-ml-status'] as const) : null, () => getMlStatus());

  const queryParams: StockRiskQueryParams = useMemo(
    () => ({
      ...(categoryFilter !== 'ALL' ? { id_kategori: categoryFilter } : {}),
      ...(riskFilter !== 'ALL' ? { risk_category: riskFilter } : {}),
    }),
    [categoryFilter, riskFilter],
  );

  const {
    data: riskData,
    error: riskError,
    isLoading: isRiskLoading,
    isValidating: isRiskValidating,
    mutate: mutateRisk,
  } = useSWR(
    !isPreviewMode ? (['analytics-stock-risk', userRole, queryParams] as const) : null,
    ([, , params]) => getStockRiskAnalysis(params),
  );

  const categories = useMemo(
    () => (isPreviewMode ? CATEGORIES_DUMMY_PAYLOAD.data : (categoriesData?.items ?? [])),
    [isPreviewMode, categoriesData],
  );

  const effectiveMlStatus = isPreviewMode ? ML_STATUS_DUMMY : mlStatusData;

  const effectiveRiskResponse = useMemo(() => {
    if (!isPreviewMode) {
      return riskData ?? null;
    }

    const baseProducts = initialEmpty ? [] : STOCK_RISK_DUMMY.produk;
    const byCategory =
      categoryFilter === 'ALL'
        ? baseProducts
        : baseProducts.filter((item) => item.kategori.id === categoryFilter);
    const byRisk =
      riskFilter === 'ALL'
        ? byCategory
        : byCategory.filter((item) => item.risk_category === riskFilter);

    return {
      ...STOCK_RISK_DUMMY,
      produk: byRisk,
    };
  }, [isPreviewMode, initialEmpty, riskData, categoryFilter, riskFilter]);

  const filteredProducts = useMemo(() => {
    const list = effectiveRiskResponse?.produk ?? [];
    const keyword = searchQuery.trim().toLowerCase();
    if (!keyword) {
      return list;
    }
    return list.filter(
      (item) =>
        item.nama.toLowerCase().includes(keyword) ||
        item.kategori.nama.toLowerCase().includes(keyword) ||
        (item.pemasok ?? '').toLowerCase().includes(keyword),
    );
  }, [effectiveRiskResponse, searchQuery]);

  const effectiveUiState: StockRiskUiState = isPreviewMode
    ? (initialState ?? 'ready')
    : isRiskLoading && !riskData
      ? 'loading'
      : riskError && !riskData
        ? 'error'
        : 'ready';

  const summary = effectiveRiskResponse?.ringkasan ?? {
    total_produk: 0,
    kritis: 0,
    waspada: 0,
    aman: 0,
    tidak_berlaku: 0,
    belum_dikonfigurasi: 0,
  };

  const hasActiveFilter =
    categoryFilter !== 'ALL' || riskFilter !== 'ALL' || searchQuery.trim().length > 0;

  const handleResetFilters = () => {
    setCategoryFilter('ALL');
    setRiskFilter('ALL');
    setSearchQuery('');
  };

  const handleRefresh = () => {
    if (isPreviewMode) {
      return;
    }
    void Promise.all([mutateMlStatus(), mutateRisk()]);
  };

  const handleAskAi = (prompt: string) => {
    if (isPreviewMode) {
      setNavNotice(
        `Simulasi: akan membuka Asisten AI dengan pertanyaan "${prompt.slice(0, 72)}..."`,
      );
      return;
    }
    navigate(`/assistant?q=${encodeURIComponent(prompt)}`);
  };

  const handleGoToStock = () => {
    if (isPreviewMode) {
      setNavNotice('Simulasi: navigasi ke Pergerakan Stok belum aktif pada mode preview.');
      return;
    }
    navigate('/stock');
  };

  const handleNavSelect = (key: NavigationKey) => {
    if (onNavSelect) {
      onNavSelect(key);
      return;
    }
    if (key === 'stock-risk') {
      return;
    }
    const targetItem = NAVIGATION_ITEMS.find((item) => item.key === key);
    setNavNotice(
      `Simulasi: navigasi ke menu "${targetItem?.label ?? key}" belum dihubungkan ke router.`,
    );
  };

  const clusterEntries = useMemo(() => {
    if (!effectiveMlStatus?.cluster_mapping) {
      return [];
    }
    return Object.entries(effectiveMlStatus.cluster_mapping).sort(([a], [b]) =>
      a.localeCompare(b, 'en'),
    );
  }, [effectiveMlStatus]);

  const errorMessage = riskError
    ? normalizeApiError(riskError).message
    : 'Gagal mengambil hasil analisis klasterisasi risiko stok.';

  return (
    <ApplicationLayout
      pageTitle="Analisis Risiko"
      userName={userName}
      userRole={userRole}
      activeNavKey="stock-risk"
      onNavSelect={handleNavSelect}
    >
      <div className="space-y-6">
        {navNotice && (
          <div
            role="status"
            aria-live="polite"
            className="flex items-center justify-between gap-3 rounded-large border border-border bg-surface px-4 py-3 text-body text-text-primary"
          >
            <span>{navNotice}</span>
            <button
              type="button"
              onClick={() => setNavNotice(null)}
              aria-label="Tutup pemberitahuan"
              className="rounded-control p-1 text-text-secondary hover:bg-surface-subtle cursor-pointer"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        )}

        <header className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-heading-page text-text-primary">
                Analisis Risiko Stok
              </h1>
              {isPreviewMode && (
                <span className="inline-flex items-center rounded-pill bg-primary-soft px-2.5 py-0.5 text-caption text-primary">
                  DATA SIMULASI
                </span>
              )}
            </div>
            <p className="mt-1 text-body text-text-secondary">
              Pantau produk yang berisiko habis berdasarkan sisa stok dan batas minimumnya untuk
              menentukan prioritas belanja.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Button
              type="button"
              variant="secondary"
              disabled={isRiskValidating}
              onClick={handleRefresh}
            >
              <RefreshCw
                className={`h-4 w-4 shrink-0 ${isRiskValidating ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span>{isRiskValidating ? 'Memuat…' : 'Muat Ulang'}</span>
            </Button>
          </div>
        </header>

        {/* Kartu status layanan analisis stok */}
        <section
          aria-label="Status analisis stok otomatis"
          className="rounded-dialog border border-border bg-surface p-4 md:p-5"
        >
          {!isPreviewMode && isMlStatusLoading && !mlStatusData ? (
            <div className="flex items-center gap-3 text-body text-text-secondary">
              <Cpu className="h-5 w-5 text-primary" aria-hidden="true" />
              <span>Memeriksa status layanan analisis stok…</span>
            </div>
          ) : !isPreviewMode && mlStatusError && !mlStatusData ? (
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-3">
                <Activity className="mt-0.5 h-5 w-5 shrink-0 text-stock-out" aria-hidden="true" />
                <div>
                  <p className="text-label text-stock-out">
                    Layanan analisis stok sedang tidak tersedia
                  </p>
                  <p className="text-caption text-text-secondary">
                    {normalizeApiError(mlStatusError).message}
                  </p>
                </div>
              </div>
              <Button type="button" variant="secondary" onClick={() => void mutateMlStatus()}>
                Coba Lagi
              </Button>
            </div>
          ) : effectiveMlStatus ? (
            <div className="space-y-3">
              <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="inline-flex h-9 w-9 items-center justify-center rounded-control bg-primary-soft text-primary">
                    <Cpu className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-label text-text-primary">Analisis Stok Otomatis</p>
                      <span
                        className={`inline-flex items-center rounded-pill px-2.5 py-0.5 text-caption font-semibold ${
                          effectiveMlStatus.model_loaded
                            ? 'bg-stock-normal-bg text-stock-normal'
                            : 'bg-stock-out-bg text-stock-out'
                        }`}
                      >
                        {effectiveMlStatus.model_loaded ? 'Aktif' : 'Belum Siap'}
                      </span>
                    </div>
                    <p className="text-caption text-text-secondary">
                      {effectiveMlStatus.n_clusters} kelompok kondisi · Diperbarui:{' '}
                      {formatAnalysisTime(effectiveRiskResponse?.waktu_analisis)}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {clusterEntries.map(([clusterId, label]) => {
                    const riskStatus =
                      label === 'Kritis' || label === 'Waspada' || label === 'Aman'
                        ? (label as ProductRiskStatus)
                        : 'Tidak Berlaku';
                    const badge = getRiskBadgePresentation(riskStatus);
                    return (
                      <span
                        key={clusterId}
                        className={`inline-flex items-center rounded-pill px-2.5 py-1 text-caption font-semibold ${badge.badgeClass}`}
                      >
                        <span>{label}</span>
                      </span>
                    );
                  })}

                  {effectiveMlStatus.limitations.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setShowLimitations((prev) => !prev)}
                      aria-expanded={showLimitations}
                      className="inline-flex items-center gap-1 rounded-control border border-border px-2.5 py-1 text-caption font-medium text-text-secondary hover:bg-surface-subtle cursor-pointer"
                    >
                      <span>Catatan Analisis</span>
                      {showLimitations ? (
                        <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                      ) : (
                        <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                    </button>
                  )}
                </div>
              </div>

              {showLimitations && effectiveMlStatus.limitations.length > 0 && (
                <ul className="list-disc space-y-1 border-t border-border pt-3 pl-5 text-caption text-text-secondary">
                  {effectiveMlStatus.limitations.map((note, idx) => (
                    <li key={idx}>{note}</li>
                  ))}
                </ul>
              )}
            </div>
          ) : null}
        </section>

        {/* Ringkasan KPI klasterisasi */}
        <section aria-label="Ringkasan kategori risiko stok">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            <button
              type="button"
              onClick={() => setRiskFilter('ALL')}
              className={`rounded-dialog border p-4 text-left transition-colors cursor-pointer ${
                riskFilter === 'ALL'
                  ? 'border-primary bg-primary-soft/50'
                  : 'border-border bg-surface hover:bg-surface-subtle'
              }`}
            >
              <p className="text-caption font-semibold text-text-secondary">Total Produk</p>
              <p className="mt-1.5 text-heading-page text-text-primary tabular-nums">
                {summary.total_produk}
              </p>
              <p className="mt-0.5 text-caption text-text-muted">Semua produk aktif</p>
            </button>

            <button
              type="button"
              onClick={() => setRiskFilter('Kritis')}
              className={`rounded-dialog border p-4 text-left transition-colors cursor-pointer ${
                riskFilter === 'Kritis'
                  ? 'border-stock-out bg-stock-out-bg/40'
                  : 'border-border bg-surface hover:bg-surface-subtle'
              }`}
            >
              <p className="text-caption font-semibold text-stock-out">Kritis</p>
              <p className="mt-1.5 text-heading-page text-stock-out tabular-nums">
                {summary.kritis}
              </p>
              <p className="mt-0.5 text-caption text-text-muted">Restock segera</p>
            </button>

            <button
              type="button"
              onClick={() => setRiskFilter('Waspada')}
              className={`rounded-dialog border p-4 text-left transition-colors cursor-pointer ${
                riskFilter === 'Waspada'
                  ? 'border-stock-low bg-stock-low-bg/40'
                  : 'border-border bg-surface hover:bg-surface-subtle'
              }`}
            >
              <p className="text-caption font-semibold text-stock-low">Waspada</p>
              <p className="mt-1.5 text-heading-page text-stock-low tabular-nums">
                {summary.waspada}
              </p>
              <p className="mt-0.5 text-caption text-text-muted">Mendekati minimum</p>
            </button>

            <button
              type="button"
              onClick={() => setRiskFilter('Aman')}
              className={`rounded-dialog border p-4 text-left transition-colors cursor-pointer ${
                riskFilter === 'Aman'
                  ? 'border-stock-normal bg-stock-normal-bg/40'
                  : 'border-border bg-surface hover:bg-surface-subtle'
              }`}
            >
              <p className="text-caption font-semibold text-stock-normal">Aman</p>
              <p className="mt-1.5 text-heading-page text-stock-normal tabular-nums">
                {summary.aman}
              </p>
              <p className="mt-0.5 text-caption text-text-muted">Stok mencukupi</p>
            </button>

            <button
              type="button"
              onClick={() => setRiskFilter('Belum Dikonfigurasi')}
              className={`col-span-2 rounded-dialog border p-4 text-left transition-colors sm:col-span-1 cursor-pointer ${
                riskFilter === 'Belum Dikonfigurasi'
                  ? 'border-primary bg-primary-soft/50'
                  : 'border-border bg-surface hover:bg-surface-subtle'
              }`}
            >
              <p className="text-caption font-semibold text-text-secondary">
                Belum Diatur / Non-Fisik
              </p>
              <p className="mt-1.5 text-heading-page text-text-primary tabular-nums">
                {summary.belum_dikonfigurasi + summary.tidak_berlaku}
              </p>
              <p className="mt-0.5 text-caption text-text-muted">
                {summary.belum_dikonfigurasi} belum diatur · {summary.tidak_berlaku} non-fisik
              </p>
            </button>
          </div>
        </section>

        {/* Kartu gabungan filter + tabel klasterisasi */}
        <section
          aria-label="Daftar hasil klasterisasi risiko stok"
          className="overflow-hidden rounded-dialog border border-border bg-surface"
        >
          {/* Strip filter */}
          <div className="border-b border-border bg-surface-subtle/60 p-4 md:p-5">
            <div className="grid grid-cols-1 gap-3 md:grid-cols-12 md:items-end">
              <div className="md:col-span-4">
                <label
                  htmlFor="risk-search-input"
                  className="mb-1.5 block text-label text-text-primary"
                >
                  Cari Produk
                </label>
                <div className="relative">
                  <Search
                    className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted"
                    aria-hidden="true"
                  />
                  <input
                    id="risk-search-input"
                    type="search"
                    value={searchQuery}
                    onChange={(event) => setSearchQuery(event.target.value)}
                    placeholder="Nama produk, kategori, atau pemasok…"
                    className="h-control w-full rounded-control border border-control-border-accessible bg-surface pl-9 pr-3 text-body text-text-primary placeholder:text-text-muted"
                  />
                </div>
              </div>

              <div className="md:col-span-3">
                <SelectField
                  label="Kategori"
                  name="risk-category-filter"
                  value={categoryFilter}
                  onChange={(event) => setCategoryFilter(event.target.value)}
                  options={[
                    { value: 'ALL', label: 'Semua Kategori' },
                    ...categories.map((cat) => ({ value: cat.id, label: cat.name })),
                  ]}
                />
              </div>

              <div className="md:col-span-3">
                <SelectField
                  label="Tingkat Risiko"
                  name="risk-level-filter"
                  value={riskFilter}
                  onChange={(event) => setRiskFilter(event.target.value as RiskFilterValue)}
                  options={RISK_FILTER_OPTIONS}
                />
              </div>

              <div className="md:col-span-2">
                <Button
                  type="button"
                  variant="secondary"
                  fullWidth
                  disabled={!hasActiveFilter}
                  onClick={handleResetFilters}
                >
                  Reset Filter
                </Button>
              </div>
            </div>
          </div>

          {effectiveUiState === 'loading' ? (
            <div className="divide-y divide-border p-4 md:p-6" role="status" aria-live="polite">
              <p className="sr-only">Memuat analisis risiko stok…</p>
              {[1, 2, 3, 4, 5].map((row) => (
                <div key={row} className="flex items-center justify-between gap-4 py-4">
                  <div className="space-y-2">
                    <div className="h-4 w-48 animate-pulse rounded-small bg-border" />
                    <div className="h-3 w-32 animate-pulse rounded-small bg-surface-subtle" />
                  </div>
                  <div className="h-6 w-24 animate-pulse rounded-pill bg-border" />
                </div>
              ))}
            </div>
          ) : effectiveUiState === 'error' ? (
            <div
              role="alert"
              className="flex flex-col items-center justify-between gap-3 p-6 sm:flex-row"
            >
              <p className="text-body text-feedback-danger">{errorMessage}</p>
              <Button type="button" variant="secondary" onClick={handleRefresh}>
                Coba Lagi
              </Button>
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="p-8 text-center">
              <SlidersHorizontal
                className="mx-auto h-8 w-8 text-text-muted"
                aria-hidden="true"
              />
              <p className="mt-3 text-label text-text-primary">
                Tidak ada produk yang cocok dengan filter
              </p>
              <p className="mt-1 text-caption text-text-secondary">
                Ubah kata kunci pencarian atau atur ulang filter kategori dan tingkat risiko.
              </p>
              {hasActiveFilter && (
                <div className="mt-4">
                  <Button type="button" variant="secondary" onClick={handleResetFilters}>
                    Tampilkan Semua
                  </Button>
                </div>
              )}
            </div>
          ) : (
            <>
              {/* Tabel Desktop */}
              <div className="hidden overflow-x-auto md:block">
                <table className="w-full border-collapse text-left">
                  <thead>
                    <tr className="border-b border-border bg-surface text-caption text-text-secondary">
                      <th scope="col" className="w-12 px-4 py-3 font-medium">
                        No.
                      </th>
                      <th scope="col" className="px-4 py-3 font-medium">
                        Produk
                      </th>
                      <th scope="col" className="px-4 py-3 font-medium">
                        Stok / Minimum
                      </th>
                      <th scope="col" className="px-4 py-3 font-medium">
                        Tingkat Risiko
                      </th>
                      <th scope="col" className="px-4 py-3 font-medium">
                        Perbandingan Stok
                      </th>
                      <th scope="col" className="px-4 py-3 font-medium">
                        Saran Tindakan
                      </th>
                      <th scope="col" className="px-4 py-3 text-right font-medium">
                        Aksi
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {filteredProducts.map((item, index) => {
                      const badge = getRiskBadgePresentation(item.risk_category);
                      const RiskIcon = badge.Icon;

                      return (
                        <tr key={item.id_produk} className="align-top hover:bg-surface-subtle/50">
                          <td className="px-4 py-3.5 text-body text-text-muted tabular-nums">
                            {index + 1}
                          </td>
                          <td className="px-4 py-3.5">
                            <p className="text-body font-semibold text-text-primary">{item.nama}</p>
                            <p className="text-caption text-text-secondary">
                              {item.kategori.nama}
                              {item.pemasok ? ` · ${item.pemasok}` : ''}
                            </p>
                          </td>
                          <td className="px-4 py-3.5 text-body tabular-nums">
                            {item.jenis_persediaan === 'fisik' ? (
                              <div>
                                <p className="font-semibold text-text-primary">
                                  {formatStockQuantity(item.jumlah_stok)} {item.satuan}
                                </p>
                                <p className="text-caption text-text-muted">
                                  Min. {formatStockQuantity(item.stok_minimum)} {item.satuan}
                                </p>
                              </div>
                            ) : (
                              <span className="text-caption text-text-muted">Non-fisik</span>
                            )}
                          </td>
                          <td className="px-4 py-3.5">
                            <div className="flex flex-col items-start gap-1">
                              <span
                                className={`inline-flex items-center gap-1.5 rounded-pill px-2.5 py-1 text-caption font-semibold ${badge.badgeClass}`}
                              >
                                <RiskIcon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                                <span>{badge.label}</span>
                              </span>
                              {item.outside_training_range ? (
                                <span className="text-caption text-text-muted">
                                  Perlu dicek manual
                                </span>
                              ) : item.risk_category === 'Belum Dikonfigurasi' ? (
                                <span className="text-caption text-text-muted">
                                  Atur batas minimum
                                </span>
                              ) : null}
                            </div>
                          </td>
                          <td className="px-4 py-3.5 text-caption text-text-secondary tabular-nums">
                            {item.features ? (
                              <div className="space-y-0.5">
                                <p className="font-semibold text-text-primary">
                                  {formatStockRatioPercent(item.features.rasio_stok_minimum)}
                                </p>
                                <p>
                                  {formatStockDifference(item.features.selisih_stok, item.satuan)}
                                </p>
                              </div>
                            ) : (
                              <span>—</span>
                            )}
                          </td>
                          <td className="max-w-xs px-4 py-3.5 text-caption text-text-secondary">
                            {item.recommendation}
                          </td>
                          <td className="px-4 py-3.5 text-right">
                            <div className="flex justify-end gap-2">
                              <button
                                type="button"
                                onClick={() => handleAskAi(buildProductAiPrompt(item))}
                                className="inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-control border border-control-border-accessible bg-surface px-2.5 text-caption font-semibold text-text-primary hover:bg-surface-subtle cursor-pointer"
                              >
                                <Bot className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                                <span>Tanya AI</span>
                              </button>
                              {item.jenis_persediaan === 'fisik' &&
                                (item.risk_category === 'Kritis' ||
                                  item.risk_category === 'Waspada') && (
                                  <button
                                    type="button"
                                    onClick={handleGoToStock}
                                    className="inline-flex h-9 shrink-0 items-center whitespace-nowrap rounded-control bg-primary px-2.5 text-caption font-semibold text-surface hover:bg-primary-hover cursor-pointer"
                                  >
                                    Catat Stok
                                  </button>
                                )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Daftar Kartu Mobile */}
              <ul className="divide-y divide-border md:hidden">
                {filteredProducts.map((item, index) => {
                  const badge = getRiskBadgePresentation(item.risk_category);
                  const RiskIcon = badge.Icon;

                  return (
                    <li key={item.id_produk} className="space-y-2.5 p-4">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-body font-semibold text-text-primary">
                            <span className="mr-1.5 text-caption font-normal text-text-muted tabular-nums">
                              #{index + 1}
                            </span>
                            {item.nama}
                          </p>
                          <p className="text-caption text-text-secondary">{item.kategori.nama}</p>
                        </div>

                        <span
                          className={`inline-flex shrink-0 items-center gap-1 rounded-pill px-2.5 py-1 text-caption font-semibold ${badge.badgeClass}`}
                        >
                          <RiskIcon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          <span>{badge.label}</span>
                        </span>
                      </div>

                      {item.jenis_persediaan === 'fisik' && (
                        <div className="flex flex-wrap gap-x-4 gap-y-1 text-caption text-text-secondary tabular-nums">
                          <span>
                            Stok: <strong className="text-text-primary">{formatStockQuantity(item.jumlah_stok)} {item.satuan}</strong>
                          </span>
                          <span>
                            Min: <strong className="text-text-primary">{formatStockQuantity(item.stok_minimum)} {item.satuan}</strong>
                          </span>
                          {item.features && (
                            <span>
                              Perbandingan:{' '}
                              <strong className="text-text-primary">
                                {formatStockRatioPercent(item.features.rasio_stok_minimum)}
                              </strong>
                            </span>
                          )}
                        </div>
                      )}

                      <p className="text-caption text-text-secondary">{item.recommendation}</p>

                      <div className="flex flex-wrap gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => handleAskAi(buildProductAiPrompt(item))}
                          className="inline-flex h-9 items-center gap-1.5 rounded-control border border-control-border-accessible bg-surface px-3 text-caption font-semibold text-text-primary hover:bg-surface-subtle cursor-pointer"
                        >
                          <Bot className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                          <span>Tanya AI</span>
                        </button>
                        {item.jenis_persediaan === 'fisik' &&
                          (item.risk_category === 'Kritis' || item.risk_category === 'Waspada') && (
                            <button
                              type="button"
                              onClick={handleGoToStock}
                              className="inline-flex h-9 items-center rounded-control bg-primary px-3 text-caption font-semibold text-surface hover:bg-primary-hover cursor-pointer"
                            >
                              Catat Stok
                            </button>
                          )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            </>
          )}
        </section>
      </div>
    </ApplicationLayout>
  );
}
