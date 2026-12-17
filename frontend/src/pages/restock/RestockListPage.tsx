import { useMemo, useState } from 'react';
import useSWR from 'swr';
import { AlertCircle, AlertTriangle, ClipboardList, X } from 'lucide-react';
import { normalizeApiError } from '../../api/client';
import { ApplicationLayout } from '../../components/layout/ApplicationLayout';
import { NAVIGATION_ITEMS, type NavigationKey } from '../../components/layout/navigationItems';
import { Button } from '../../components/ui/Button';
import { SelectField } from '../../components/ui/SelectField';
import { CATEGORIES_DUMMY_PAYLOAD } from '../../data/mock/categories';
import { formatRestockDeficit, getRestockDummyItems } from '../../data/mock/restock';
import { getCategories } from '../../services/category.service';
import { getRestockList } from '../../services/restock.service';
import type { UserRole } from '../../types/auth';
import type {
  GetRestockListParams,
  RestockListItem,
  RestockStatusCode,
} from '../../types/restock';
import { formatRupiah } from '../../utils/format';
import { formatStockQuantity } from '../../utils/stock';

export type RestockListUiState = 'ready' | 'loading' | 'error';

export interface RestockListPageProps {
  userRole: UserRole;
  userName: string;
  initialState?: RestockListUiState;
  initialEmpty?: boolean;
  onNavSelect?: (key: NavigationKey) => void;
}

const RESTOCK_PAGE_LIMIT = 20;
const CATEGORY_DROPDOWN_PARAMS = { halaman: 1, limit: 100 } as const;
const CATEGORY_DROPDOWN_SWR_KEY = ['categories', CATEGORY_DROPDOWN_PARAMS] as const;

export function RestockListPage({
  userRole,
  userName,
  initialState,
  initialEmpty,
  onNavSelect,
}: RestockListPageProps) {
  const isOwner = userRole === 'OWNER';
  // Mode preview DEV aktif hanya ketika props simulasi diberikan eksplisit oleh App.tsx.
  const isPreviewMode = initialState !== undefined || initialEmpty !== undefined;

  // State khusus mode DEV preview agar tidak memanggil backend saat ?preview=restock dibuka.
  const [previewItems] = useState<readonly RestockListItem[]>(() =>
    initialEmpty ? [] : getRestockDummyItems()
  );
  const [previewUiState, setPreviewUiState] = useState<RestockListUiState>(initialState ?? 'ready');

  // State filter dan pagination daftar restock.
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [currentPage, setCurrentPage] = useState(1);
  const [navNotice, setNavNotice] = useState<string | null>(null);

  // Mengambil daftar kategori dari Category Service menggunakan cache key yang sama dengan CategoryPage.
  const { data: categoriesData } = useSWR(
    !isPreviewMode ? CATEGORY_DROPDOWN_SWR_KEY : null,
    () => getCategories(CATEGORY_DROPDOWN_PARAMS),
  );

  const categories = useMemo(
    () => (isPreviewMode ? CATEGORIES_DUMMY_PAYLOAD.data : (categoriesData?.items ?? [])),
    [isPreviewMode, categoriesData],
  );

  const listQueryParams: GetRestockListParams = useMemo(
    () => ({
      ...(categoryFilter !== 'ALL' ? { id_kategori: categoryFilter } : {}),
      ...(statusFilter !== 'ALL' ? { status_stok: statusFilter as RestockStatusCode } : {}),
      halaman: currentPage,
      limit: RESTOCK_PAGE_LIMIT,
    }),
    [categoryFilter, statusFilter, currentPage],
  );

  // Cache key terisolasi per userRole agar data sensitif OWNER (harga_beli) tidak bocor ke KEEPER.
  const restockSwrKey = !isPreviewMode ? (['restock-list', userRole, listQueryParams] as const) : null;
  const {
    data: restockData,
    error: restockError,
    isLoading: isApiLoading,
    mutate: mutateRestock,
  } = useSWR(restockSwrKey, ([, , params]) => getRestockList(params));

  // Mengambil total count akurat OUT_OF_STOCK & LOW melalui request ringan (limit=1) saat statusFilter === 'ALL'.
  const shouldFetchSplitCounts = !isPreviewMode && statusFilter === 'ALL';
  const outCountKey = shouldFetchSplitCounts
    ? ([
        'restock-list',
        userRole,
        'summary-count',
        'OUT_OF_STOCK',
        categoryFilter !== 'ALL' ? categoryFilter : 'ALL',
      ] as const)
    : null;
  const lowCountKey = shouldFetchSplitCounts
    ? ([
        'restock-list',
        userRole,
        'summary-count',
        'LOW',
        categoryFilter !== 'ALL' ? categoryFilter : 'ALL',
      ] as const)
    : null;

  const { data: outCountData } = useSWR(outCountKey, () =>
    getRestockList({
      ...(categoryFilter !== 'ALL' ? { id_kategori: categoryFilter } : {}),
      status_stok: 'OUT_OF_STOCK',
      halaman: 1,
      limit: 1,
    }),
  );

  const { data: lowCountData } = useSWR(lowCountKey, () =>
    getRestockList({
      ...(categoryFilter !== 'ALL' ? { id_kategori: categoryFilter } : {}),
      status_stok: 'LOW',
      halaman: 1,
      limit: 1,
    }),
  );

  const filteredPreviewItems = useMemo(() => {
    return previewItems.filter((item) => {
      if (categoryFilter !== 'ALL' && item.kategori.id !== categoryFilter) {
        return false;
      }
      if (statusFilter !== 'ALL' && item.status_stok_kode !== statusFilter) {
        return false;
      }
      return true;
    });
  }, [previewItems, categoryFilter, statusFilter]);

  const displayedItems = isPreviewMode ? filteredPreviewItems : (restockData?.items ?? []);
  const paginationMeta = isPreviewMode ? null : (restockData?.meta ?? null);

  const effectiveUiState: RestockListUiState = isPreviewMode
    ? previewUiState
    : isApiLoading && !restockData
      ? 'loading'
      : restockError
        ? 'error'
        : 'ready';

  const summaryCounts = useMemo(() => {
    if (isPreviewMode) {
      let outCount = 0;
      let lowCount = 0;

      for (const item of filteredPreviewItems) {
        if (item.status_stok_kode === 'OUT_OF_STOCK') {
          outCount += 1;
        } else if (item.status_stok_kode === 'LOW') {
          lowCount += 1;
        }
      }

      return { outCount, lowCount };
    }

    if (statusFilter === 'OUT_OF_STOCK') {
      return { outCount: restockData?.meta.totalData ?? 0, lowCount: 0 };
    }
    if (statusFilter === 'LOW') {
      return { outCount: 0, lowCount: restockData?.meta.totalData ?? 0 };
    }

    return {
      outCount: outCountData?.meta.totalData ?? 0,
      lowCount: lowCountData?.meta.totalData ?? 0,
    };
  }, [isPreviewMode, filteredPreviewItems, statusFilter, restockData, outCountData, lowCountData]);

  const hasActiveFilter = categoryFilter !== 'ALL' || statusFilter !== 'ALL';

  const handleResetFilters = () => {
    setCategoryFilter('ALL');
    setStatusFilter('ALL');
    setCurrentPage(1);
  };

  const handleNavSelect = (key: NavigationKey) => {
    if (onNavSelect) {
      onNavSelect(key);
      return;
    }
    if (key === 'restock-list') return;
    const targetItem = NAVIGATION_ITEMS.find((item) => item.key === key);
    setNavNotice(`Simulasi: navigasi ke menu "${targetItem?.label ?? key}" belum dihubungkan ke router.`);
  };

  const restockErrorMessage = restockError
    ? normalizeApiError(restockError).message
    : 'Terjadi kendala saat mengambil daftar restock dari server.';

  return (
    <ApplicationLayout
      pageTitle="Daftar Restock"
      userName={userName}
      userRole={userRole}
      activeNavKey="restock-list"
      onNavSelect={handleNavSelect}
    >
      <div className="space-y-6">
        <section aria-labelledby="restock-page-title" className="space-y-4">
          <div>
            <h1 id="restock-page-title" className="text-heading-1 text-text-primary">
              Daftar Restock
            </h1>
            <p className="mt-1 text-body text-text-secondary">
              Daftar produk fisik yang stoknya habis atau menipis dan perlu segera diperhatikan.
            </p>
          </div>

          {isPreviewMode && (
            <div className="rounded-control border border-border bg-primary-soft/60 px-3.5 py-2.5 text-caption text-text-primary">
              <span className="font-semibold text-primary">DATA SIMULASI</span>
              <span className="mx-2 text-text-secondary" aria-hidden="true">
                ·
              </span>
              <span className="text-text-secondary">
                Daftar restock diturunkan dari data simulasi produk dan belum terhubung ke backend.
              </span>
            </div>
          )}

          {navNotice && (
            <div
              role="status"
              aria-live="polite"
              className="flex items-center justify-between gap-3 rounded-control border border-border bg-surface px-4 py-3 text-body text-text-primary"
            >
              <span>{navNotice}</span>
              <button
                type="button"
                onClick={() => setNavNotice(null)}
                className="inline-flex shrink-0 items-center gap-1 text-caption font-semibold text-primary hover:underline cursor-pointer"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Tutup</span>
              </button>
            </div>
          )}
        </section>

        <section aria-label="Ringkasan status restock" className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="rounded-dialog border border-border bg-surface p-5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-label text-text-secondary">Stok Habis</span>
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-control bg-stock-out/12 text-stock-out">
                <AlertCircle className="h-4 w-4" aria-hidden="true" />
              </span>
            </div>
            <p className="mt-2 text-display text-text-primary tabular-nums">{summaryCounts.outCount}</p>
            <p className="mt-1 text-caption text-text-secondary">Prioritas utama untuk segera diisi ulang</p>
          </div>

          <div className="rounded-dialog border border-border bg-surface p-5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-label text-text-secondary">Stok Menipis</span>
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-control bg-stock-low/12 text-stock-low">
                <AlertTriangle className="h-4 w-4" aria-hidden="true" />
              </span>
            </div>
            <p className="mt-2 text-display text-text-primary tabular-nums">{summaryCounts.lowCount}</p>
            <p className="mt-1 text-caption text-text-secondary">Stok di bawah atau sama dengan batas minimum</p>
          </div>
        </section>

        <section
          aria-label="Filter daftar restock"
          className="rounded-dialog border border-border bg-surface p-4 md:p-5"
        >
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <SelectField
              id="restock-category-filter"
              name="id_kategori"
              label="Kategori"
              value={categoryFilter}
              onChange={(event) => {
                setCategoryFilter(event.target.value);
                setCurrentPage(1);
              }}
              options={[
                { value: 'ALL', label: 'Semua Kategori' },
                ...categories.map((cat) => ({
                  value: cat.id,
                  label: cat.name,
                })),
              ]}
            />

            <SelectField
              id="restock-status-filter"
              name="status_stok"
              label="Status Stok"
              value={statusFilter}
              onChange={(event) => {
                setStatusFilter(event.target.value);
                setCurrentPage(1);
              }}
              options={[
                { value: 'ALL', label: 'Semua Status' },
                { value: 'OUT_OF_STOCK', label: 'Habis' },
                { value: 'LOW', label: 'Menipis' },
              ]}
            />
          </div>
        </section>

        {effectiveUiState === 'loading' ? (
          <section
            aria-label="Memuat daftar restock"
            aria-busy="true"
            className="rounded-dialog border border-border bg-surface px-6 py-12 text-center"
          >
            <p className="text-body font-semibold text-text-primary">Memuat daftar restock…</p>
            <p className="mt-1 text-caption text-text-secondary">
              {isPreviewMode ? 'Menyiapkan data simulasi daftar restock.' : 'Mengambil daftar restock dari server.'}
            </p>
          </section>
        ) : effectiveUiState === 'error' ? (
          <section
            role="alert"
            aria-label="Gagal memuat daftar restock"
            className="rounded-dialog border border-feedback-danger/30 bg-feedback-danger-bg px-6 py-12 text-center"
          >
            <h2 className="text-heading-3 text-feedback-danger">Daftar restock gagal dimuat</h2>
            <p className="mt-1 text-body text-feedback-danger">{restockErrorMessage}</p>
            <div className="mt-5">
              <Button
                type="button"
                variant="secondary"
                onClick={() => {
                  if (isPreviewMode) {
                    setPreviewUiState('ready');
                  } else {
                    void mutateRestock();
                  }
                }}
              >
                Coba Lagi
              </Button>
            </div>
          </section>
        ) : displayedItems.length === 0 ? (
          <section
            aria-label="Daftar restock kosong"
            className="rounded-dialog border border-border bg-surface px-6 py-12 text-center"
          >
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-control bg-primary-soft text-primary">
              <ClipboardList className="h-6 w-6" aria-hidden="true" />
            </div>
            <h2 className="text-heading-3 text-text-primary">
              {hasActiveFilter ? 'Tidak ada produk yang sesuai filter' : 'Semua stok dalam kondisi aman'}
            </h2>
            <p className="mt-1 text-body text-text-secondary">
              {hasActiveFilter
                ? 'Coba ubah atau reset filter kategori dan status stok.'
                : 'Saat ini tidak ada produk fisik yang berstatus habis atau menipis.'}
            </p>
            {hasActiveFilter && (
              <div className="mt-5">
                <Button type="button" variant="secondary" onClick={handleResetFilters}>
                  Reset Filter
                </Button>
              </div>
            )}
          </section>
        ) : (
          <section aria-label="Daftar produk yang perlu restock" className="space-y-4">
            <div className="hidden overflow-x-auto rounded-dialog border border-border bg-surface md:block">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="border-b border-border bg-surface-subtle text-caption font-semibold text-text-secondary">
                    <th scope="col" className="w-12 px-4 py-3">
                      No.
                    </th>
                    <th scope="col" className="px-4 py-3">
                      Nama Produk
                    </th>
                    <th scope="col" className="px-4 py-3">
                      Kategori
                    </th>
                    <th scope="col" className="px-4 py-3">
                      Pemasok
                    </th>
                    {isOwner && (
                      <th scope="col" className="px-4 py-3">
                        Harga Beli
                      </th>
                    )}
                    <th scope="col" className="px-4 py-3">
                      Stok Saat Ini
                    </th>
                    <th scope="col" className="px-4 py-3">
                      Stok Minimum
                    </th>
                    <th scope="col" className="px-4 py-3">
                      Selisih ke Minimum
                    </th>
                    <th scope="col" className="px-4 py-3">
                      Status
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border text-body text-text-primary">
                  {displayedItems.map((item, index) => {
                    const rowNumber =
                      (paginationMeta ? (paginationMeta.page - 1) * paginationMeta.limit : 0) + index + 1;
                    const isOut = item.status_stok_kode === 'OUT_OF_STOCK';
                    const supplierLabel = item.pemasok && item.pemasok.trim().length > 0 ? item.pemasok : '—';

                    return (
                      <tr key={item.id_produk} className="h-table-row">
                        <td className="w-12 px-4 py-3 text-text-muted tabular-nums">{rowNumber}</td>
                        <td className="px-4 py-3 font-semibold">{item.nama}</td>
                        <td className="px-4 py-3 text-text-secondary">{item.kategori.nama}</td>
                        <td className="px-4 py-3 text-text-secondary">{supplierLabel}</td>
                        {isOwner && (
                          <td className="px-4 py-3 tabular-nums text-text-primary">
                            {typeof item.harga_beli === 'number' ? formatRupiah(item.harga_beli) : '—'}
                          </td>
                        )}
                        <td className="px-4 py-3 tabular-nums">
                          {formatStockQuantity(item.jumlah_stok)} {item.satuan}
                        </td>
                        <td className="px-4 py-3 tabular-nums">
                          {formatStockQuantity(item.stok_minimum)} {item.satuan}
                        </td>
                        <td className="px-4 py-3 text-text-secondary">
                          {formatRestockDeficit(item.selisih_ke_stok_minimum, item.satuan)}
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`inline-flex items-center gap-1.5 rounded-control border px-2.5 py-0.5 text-caption font-semibold ${
                              isOut
                                ? 'border-stock-out/30 bg-stock-out/12 text-stock-out'
                                : 'border-stock-low/30 bg-stock-low/12 text-stock-low'
                            }`}
                          >
                            {isOut ? (
                              <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
                            ) : (
                              <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                            )}
                            <span>{isOut ? 'Habis' : 'Menipis'}</span>
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <ul className="space-y-3 md:hidden">
              {displayedItems.map((item, index) => {
                const rowNumber =
                  (paginationMeta ? (paginationMeta.page - 1) * paginationMeta.limit : 0) + index + 1;
                const isOut = item.status_stok_kode === 'OUT_OF_STOCK';
                const supplierLabel = item.pemasok && item.pemasok.trim().length > 0 ? item.pemasok : '—';

                return (
                  <li key={item.id_produk} className="rounded-dialog border border-border bg-surface p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h2 className="truncate text-body-large font-semibold text-text-primary">
                          <span className="mr-1.5 text-caption font-normal text-text-muted tabular-nums">
                            #{rowNumber}
                          </span>
                          {item.nama}
                        </h2>
                        <p className="text-caption text-text-secondary">{item.kategori.nama}</p>
                      </div>
                      <span
                        className={`inline-flex shrink-0 items-center gap-1.5 rounded-control border px-2.5 py-0.5 text-caption font-semibold ${
                          isOut
                            ? 'border-stock-out/30 bg-stock-out/12 text-stock-out'
                            : 'border-stock-low/30 bg-stock-low/12 text-stock-low'
                        }`}
                      >
                        {isOut ? (
                          <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
                        ) : (
                          <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                        <span>{isOut ? 'Habis' : 'Menipis'}</span>
                      </span>
                    </div>

                    <dl className="mt-3 grid grid-cols-2 gap-2 border-t border-border pt-3 text-caption">
                      <div>
                        <dt className="text-text-secondary">Stok Saat Ini</dt>
                        <dd className="mt-0.5 font-semibold text-text-primary tabular-nums">
                          {formatStockQuantity(item.jumlah_stok)} {item.satuan}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-text-secondary">Stok Minimum</dt>
                        <dd className="mt-0.5 font-semibold text-text-primary tabular-nums">
                          {formatStockQuantity(item.stok_minimum)} {item.satuan}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-text-secondary">Pemasok</dt>
                        <dd className="mt-0.5 font-semibold text-text-primary">{supplierLabel}</dd>
                      </div>
                      {isOwner && (
                        <div>
                          <dt className="text-text-secondary">Harga Beli</dt>
                          <dd className="mt-0.5 font-semibold text-text-primary tabular-nums">
                            {typeof item.harga_beli === 'number' ? formatRupiah(item.harga_beli) : '—'}
                          </dd>
                        </div>
                      )}
                    </dl>

                    <p className="mt-2 text-caption text-text-secondary">
                      Selisih: {formatRestockDeficit(item.selisih_ke_stok_minimum, item.satuan)}
                    </p>
                  </li>
                );
              })}
            </ul>

            {paginationMeta && (
              <nav
                aria-label="Navigasi halaman daftar restock"
                className="flex flex-col items-center justify-between gap-3 rounded-dialog border border-border bg-surface px-4 py-3 sm:flex-row"
              >
                <p className="text-caption text-text-secondary">
                  Halaman <span className="font-semibold text-text-primary">{paginationMeta.page}</span> dari{' '}
                  <span className="font-semibold text-text-primary">{paginationMeta.totalPages}</span> · Total{' '}
                  <span className="font-semibold text-text-primary">{paginationMeta.totalData}</span> produk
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
    </ApplicationLayout>
  );
}
