import { useMemo, useState } from 'react';
import { AlertCircle, AlertTriangle, ClipboardList, X } from 'lucide-react';
import { ApplicationLayout } from '../../components/layout/ApplicationLayout';
import { NAVIGATION_ITEMS, type NavigationKey } from '../../components/layout/navigationItems';
import { Button } from '../../components/ui/Button';
import { SelectField } from '../../components/ui/SelectField';
import type { UserRole } from '../../types/auth';
import type { RestockListItem } from '../../types/restock';
import { CATEGORIES_DUMMY_PAYLOAD } from '../../data/mock/categories';
import { formatRestockDeficit, getRestockDummyItems } from '../../data/mock/restock';
import { formatStockQuantity } from '../../utils/stock';

export type RestockListUiState = 'ready' | 'loading' | 'error';

export interface RestockListPageProps {
  userRole: UserRole;
  userName: string;
  initialState?: RestockListUiState;
  initialEmpty?: boolean;
  onNavSelect?: (key: NavigationKey) => void;
}

export function RestockListPage({
  userRole,
  userName,
  initialState = 'ready',
  initialEmpty = false,
  onNavSelect,
}: RestockListPageProps) {
  const [allItems] = useState<readonly RestockListItem[]>(() => (initialEmpty ? [] : getRestockDummyItems()));
  const [uiState, setUiState] = useState<RestockListUiState>(initialState);
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [navNotice, setNavNotice] = useState<string | null>(null);

  const filteredItems = useMemo(() => {
    return allItems.filter((item) => {
      if (categoryFilter !== 'ALL' && item.kategori.id !== categoryFilter) {
        return false;
      }
      if (statusFilter !== 'ALL' && item.status_stok_kode !== statusFilter) {
        return false;
      }
      return true;
    });
  }, [allItems, categoryFilter, statusFilter]);

  const summaryCounts = useMemo(() => {
    let outCount = 0;
    let lowCount = 0;

    for (const item of filteredItems) {
      if (item.status_stok_kode === 'OUT_OF_STOCK') {
        outCount += 1;
      } else if (item.status_stok_kode === 'LOW') {
        lowCount += 1;
      }
    }

    return { outCount, lowCount };
  }, [filteredItems]);

  const hasActiveFilter = categoryFilter !== 'ALL' || statusFilter !== 'ALL';

  const handleResetFilters = () => {
    setCategoryFilter('ALL');
    setStatusFilter('ALL');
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

          <div className="rounded-control border border-border bg-primary-soft/60 px-3.5 py-2.5 text-caption text-text-primary">
            <span className="font-semibold text-primary">DATA SIMULASI</span>
            <span className="mx-2 text-text-secondary" aria-hidden="true">
              ·
            </span>
            <span className="text-text-secondary">
              Daftar restock diturunkan dari data simulasi produk dan belum terhubung ke backend.
            </span>
          </div>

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
              onChange={(event) => setCategoryFilter(event.target.value)}
              options={[
                { value: 'ALL', label: 'Semua Kategori' },
                ...CATEGORIES_DUMMY_PAYLOAD.data.map((cat) => ({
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
              onChange={(event) => setStatusFilter(event.target.value)}
              options={[
                { value: 'ALL', label: 'Semua Status' },
                { value: 'OUT_OF_STOCK', label: 'Habis' },
                { value: 'LOW', label: 'Menipis' },
              ]}
            />
          </div>
        </section>

        {uiState === 'loading' ? (
          <section
            aria-label="Memuat daftar restock"
            className="rounded-dialog border border-border bg-surface px-6 py-12 text-center"
          >
            <p className="text-body font-semibold text-text-primary">Memuat daftar restock…</p>
            <p className="mt-1 text-caption text-text-secondary">Menyiapkan data simulasi daftar restock.</p>
          </section>
        ) : uiState === 'error' ? (
          <section
            aria-label="Gagal memuat daftar restock"
            className="rounded-dialog border border-border bg-surface px-6 py-12 text-center"
          >
            <h2 className="text-heading-3 text-text-primary">Daftar restock gagal dimuat</h2>
            <p className="mt-1 text-body text-text-secondary">Terjadi kendala saat menyiapkan data simulasi.</p>
            <div className="mt-5">
              <Button type="button" variant="secondary" onClick={() => setUiState('ready')}>
                Coba Lagi
              </Button>
            </div>
          </section>
        ) : filteredItems.length === 0 ? (
          <section
            aria-label="Daftar restock kosong"
            className="rounded-dialog border border-border bg-surface px-6 py-12 text-center"
          >
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-control bg-primary-soft text-primary">
              <ClipboardList className="h-6 w-6" aria-hidden="true" />
            </div>
            <h2 className="text-heading-3 text-text-primary">
              {allItems.length === 0 ? 'Semua stok dalam kondisi aman' : 'Tidak ada produk yang sesuai filter'}
            </h2>
            <p className="mt-1 text-body text-text-secondary">
              {allItems.length === 0
                ? 'Saat ini tidak ada produk fisik yang berstatus habis atau menipis.'
                : 'Coba ubah atau reset filter kategori dan status stok.'}
            </p>
            {hasActiveFilter && allItems.length > 0 && (
              <div className="mt-5">
                <Button type="button" variant="secondary" onClick={handleResetFilters}>
                  Reset Filter
                </Button>
              </div>
            )}
          </section>
        ) : (
          <section aria-label="Daftar produk yang perlu restock">
            <div className="hidden overflow-x-auto rounded-dialog border border-border bg-surface md:block">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="border-b border-border bg-surface-subtle text-caption font-semibold text-text-secondary">
                    <th scope="col" className="px-4 py-3">
                      Nama Produk
                    </th>
                    <th scope="col" className="px-4 py-3">
                      Kategori
                    </th>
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
                  {filteredItems.map((item) => {
                    const isOut = item.status_stok_kode === 'OUT_OF_STOCK';
                    return (
                      <tr key={item.id_produk} className="h-table-row">
                        <td className="px-4 py-3 font-semibold">{item.nama}</td>
                        <td className="px-4 py-3 text-text-secondary">{item.kategori.nama}</td>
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
              {filteredItems.map((item) => {
                const isOut = item.status_stok_kode === 'OUT_OF_STOCK';
                return (
                  <li key={item.id_produk} className="rounded-dialog border border-border bg-surface p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h2 className="truncate text-body-large font-semibold text-text-primary">{item.nama}</h2>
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
                    </dl>

                    <p className="mt-2 text-caption text-text-secondary">
                      Selisih: {formatRestockDeficit(item.selisih_ke_stok_minimum, item.satuan)}
                    </p>
                  </li>
                );
              })}
            </ul>
          </section>
        )}
      </div>
    </ApplicationLayout>
  );
}
