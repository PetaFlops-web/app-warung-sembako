import { useMemo, useState } from 'react';
import useSWR from 'swr';
import {
  CircleCheck,
  CircleOff,
  Pencil,
  Plus,
  Search,
  ShieldAlert,
  UserCheck,
  Users,
  UserX,
  X,
} from 'lucide-react';
import { normalizeApiError } from '../../api/client';
import { ApplicationLayout } from '../../components/layout/ApplicationLayout';
import { NAVIGATION_ITEMS, type NavigationKey } from '../../components/layout/navigationItems';
import { Button } from '../../components/ui/Button';
import { SelectField } from '../../components/ui/SelectField';
import { KEEPERS_DUMMY_ITEMS } from '../../data/mock/keepers';
import {
  createKeeper,
  deactivateKeeper,
  getKeepers,
  updateKeeper,
} from '../../services/keeper.service';
import type { UserRole } from '../../types/auth';
import type {
  GetKeepersParams,
  KeeperItem,
  KeeperStatusFilter,
} from '../../types/keeper';
import { KeeperDeactivateModal } from './KeeperDeactivateModal';
import {
  KeeperFormModal,
  type KeeperFormMode,
  type KeeperFormSubmitValues,
} from './KeeperFormModal';

export type KeeperPageUiState = 'ready' | 'loading' | 'error';

export interface KeeperPageProps {
  userRole: UserRole;
  userName: string;
  initialState?: KeeperPageUiState;
  initialEmpty?: boolean;
  onNavSelect?: (key: NavigationKey) => void;
}

const KEEPER_PAGE_LIMIT = 20;

const STATUS_FILTER_OPTIONS: readonly { value: KeeperStatusFilter; label: string }[] = [
  { value: 'all', label: 'Semua Status' },
  { value: 'true', label: 'Aktif' },
  { value: 'false', label: 'Nonaktif' },
];

function formatCreatedDate(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return '—';
  }
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

let previewKeeperSeq = 100;

// Halaman Manajemen Akun Penjaga (KEEPER) khusus untuk OWNER.
export function KeeperPage({
  userRole,
  userName,
  initialState,
  initialEmpty,
  onNavSelect,
}: KeeperPageProps) {
  const isOwner = userRole === 'OWNER';
  const isPreviewMode = initialState !== undefined || initialEmpty !== undefined;

  const [previewKeepers, setPreviewKeepers] = useState<KeeperItem[]>(() =>
    initialEmpty ? [] : KEEPERS_DUMMY_ITEMS,
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<KeeperStatusFilter>('all');
  const [currentPage, setCurrentPage] = useState(1);

  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null,
  );
  const [navNotice, setNavNotice] = useState<string | null>(null);

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [formMode, setFormMode] = useState<KeeperFormMode>('add');
  const [selectedKeeper, setSelectedKeeper] = useState<KeeperItem | null>(null);
  const [isSubmittingForm, setIsSubmittingForm] = useState(false);
  const [formServerError, setFormServerError] = useState<string | null>(null);

  const [keeperToDeactivate, setKeeperToDeactivate] = useState<KeeperItem | null>(null);
  const [isDeactivating, setIsDeactivating] = useState(false);
  const [deactivateError, setDeactivateError] = useState<string | null>(null);
  const [reactivatingId, setReactivatingId] = useState<number | null>(null);

  const listQueryParams: GetKeepersParams = useMemo(
    () => ({
      ...(searchQuery.trim() ? { q: searchQuery.trim() } : {}),
      aktif: statusFilter,
      halaman: currentPage,
      limit: KEEPER_PAGE_LIMIT,
    }),
    [searchQuery, statusFilter, currentPage],
  );

  const shouldFetchLive = !isPreviewMode && isOwner;

  const {
    data: keepersData,
    error: keepersError,
    isLoading: isKeepersLoading,
    mutate: mutateKeepers,
  } = useSWR(
    shouldFetchLive ? (['keepers', userRole, listQueryParams] as const) : null,
    ([, , params]) => getKeepers(params),
  );

  const { data: activeCountData, mutate: mutateActiveCount } = useSWR(
    shouldFetchLive ? (['keepers', userRole, 'count-active'] as const) : null,
    () => getKeepers({ aktif: 'true', halaman: 1, limit: 1 }),
  );

  const { data: inactiveCountData, mutate: mutateInactiveCount } = useSWR(
    shouldFetchLive ? (['keepers', userRole, 'count-inactive'] as const) : null,
    () => getKeepers({ aktif: 'false', halaman: 1, limit: 1 }),
  );

  const filteredPreviewItems = useMemo(() => {
    const keyword = searchQuery.trim().toLowerCase();
    return previewKeepers.filter((item) => {
      if (statusFilter === 'true' && !item.aktif) {
        return false;
      }
      if (statusFilter === 'false' && item.aktif) {
        return false;
      }
      if (
        keyword &&
        !item.nama.toLowerCase().includes(keyword) &&
        !item.email.toLowerCase().includes(keyword)
      ) {
        return false;
      }
      return true;
    });
  }, [previewKeepers, searchQuery, statusFilter]);

  const displayedKeepers = isPreviewMode ? filteredPreviewItems : (keepersData?.items ?? []);
  const paginationMeta = isPreviewMode ? null : (keepersData?.meta ?? null);

  const summaryCounts = useMemo(() => {
    if (isPreviewMode) {
      const activeCount = previewKeepers.filter((item) => item.aktif).length;
      const inactiveCount = previewKeepers.length - activeCount;
      return {
        total: previewKeepers.length,
        active: activeCount,
        inactive: inactiveCount,
      };
    }

    const active = activeCountData?.meta.totalData ?? 0;
    const inactive = inactiveCountData?.meta.totalData ?? 0;
    return {
      total: active + inactive,
      active,
      inactive,
    };
  }, [isPreviewMode, previewKeepers, activeCountData, inactiveCountData]);

  const effectiveUiState: KeeperPageUiState = isPreviewMode
    ? (initialState ?? 'ready')
    : isKeepersLoading && !keepersData
      ? 'loading'
      : keepersError && !keepersData
        ? 'error'
        : 'ready';

  const hasActiveFilter = searchQuery.trim().length > 0 || statusFilter !== 'all';

  const revalidateAllKeeperQueries = async () => {
    await Promise.all([mutateKeepers(), mutateActiveCount(), mutateInactiveCount()]);
  };

  const handleResetFilters = () => {
    setSearchQuery('');
    setStatusFilter('all');
    setCurrentPage(1);
  };

  const handleOpenAddModal = () => {
    if (!isOwner) {
      return;
    }
    setFormMode('add');
    setSelectedKeeper(null);
    setFormServerError(null);
    setIsFormOpen(true);
  };

  const handleOpenEditModal = (keeper: KeeperItem) => {
    if (!isOwner) {
      return;
    }
    setFormMode('edit');
    setSelectedKeeper(keeper);
    setFormServerError(null);
    setIsFormOpen(true);
  };

  const handleCloseFormModal = () => {
    if (isSubmittingForm) {
      return;
    }
    setIsFormOpen(false);
    setFormServerError(null);
  };

  const handleSubmitForm = async (values: KeeperFormSubmitValues) => {
    if (!isOwner || isSubmittingForm) {
      return;
    }

    if (isPreviewMode) {
      const nowIso = new Date().toISOString();
      if (formMode === 'add') {
        previewKeeperSeq += 1;
        const created: KeeperItem = {
          id: previewKeeperSeq,
          nama: values.nama,
          email: values.email,
          peran: 'KEEPER',
          aktif: true,
          dibuat_pada: nowIso,
          diperbarui_pada: nowIso,
        };
        setPreviewKeepers((prev) => [created, ...prev]);
        setFeedback({ type: 'success', text: `Akun penjaga "${values.nama}" ditambahkan.` });
      } else if (selectedKeeper) {
        setPreviewKeepers((prev) =>
          prev.map((item) =>
            item.id === selectedKeeper.id
              ? {
                  ...item,
                  nama: values.nama,
                  email: values.email,
                  aktif: values.aktif ?? item.aktif,
                  diperbarui_pada: nowIso,
                }
              : item,
          ),
        );
        setFeedback({ type: 'success', text: `Data penjaga "${values.nama}" diperbarui.` });
      }
      setIsFormOpen(false);
      return;
    }

    setIsSubmittingForm(true);
    setFormServerError(null);

    try {
      if (formMode === 'add') {
        await createKeeper({
          nama: values.nama,
          email: values.email,
          password: values.password ?? '',
        });
        setFeedback({ type: 'success', text: `Akun penjaga "${values.nama}" berhasil dibuat.` });
      } else if (selectedKeeper) {
        await updateKeeper(selectedKeeper.id, {
          nama: values.nama,
          email: values.email,
          ...(values.password ? { password: values.password } : {}),
          ...(values.aktif !== undefined ? { aktif: values.aktif } : {}),
        });
        setFeedback({ type: 'success', text: `Data penjaga "${values.nama}" berhasil diperbarui.` });
      }

      setIsFormOpen(false);
      await revalidateAllKeeperQueries();
    } catch (error) {
      setFormServerError(normalizeApiError(error).message);
    } finally {
      setIsSubmittingForm(false);
    }
  };

  const handleConfirmDeactivate = async (keeper: KeeperItem) => {
    if (!isOwner || isDeactivating) {
      return;
    }

    if (isPreviewMode) {
      setPreviewKeepers((prev) =>
        prev.map((item) => (item.id === keeper.id ? { ...item, aktif: false } : item)),
      );
      setKeeperToDeactivate(null);
      setFeedback({ type: 'success', text: `Akun penjaga "${keeper.nama}" dinonaktifkan.` });
      return;
    }

    setIsDeactivating(true);
    setDeactivateError(null);

    try {
      await deactivateKeeper(keeper.id);
      setKeeperToDeactivate(null);
      setFeedback({
        type: 'success',
        text: `Akun "${keeper.nama}" dinonaktifkan dan sesi loginnya telah dicabut.`,
      });
      await revalidateAllKeeperQueries();
    } catch (error) {
      setDeactivateError(normalizeApiError(error).message);
    } finally {
      setIsDeactivating(false);
    }
  };

  const handleReactivateKeeper = async (keeper: KeeperItem) => {
    if (!isOwner || reactivatingId !== null) {
      return;
    }

    if (isPreviewMode) {
      setPreviewKeepers((prev) =>
        prev.map((item) => (item.id === keeper.id ? { ...item, aktif: true } : item)),
      );
      setFeedback({ type: 'success', text: `Akun penjaga "${keeper.nama}" diaktifkan kembali.` });
      return;
    }

    setReactivatingId(keeper.id);
    setFeedback(null);

    try {
      await updateKeeper(keeper.id, { aktif: true });
      setFeedback({ type: 'success', text: `Akun "${keeper.nama}" berhasil diaktifkan kembali.` });
      await revalidateAllKeeperQueries();
    } catch (error) {
      setFeedback({ type: 'error', text: normalizeApiError(error).message });
    } finally {
      setReactivatingId(null);
    }
  };

  const handleNavSelect = (key: NavigationKey) => {
    if (onNavSelect) {
      onNavSelect(key);
      return;
    }
    if (key === 'keepers') {
      return;
    }
    const targetItem = NAVIGATION_ITEMS.find((item) => item.key === key);
    setNavNotice(
      `Simulasi: navigasi ke menu "${targetItem?.label ?? key}" belum dihubungkan ke router.`,
    );
  };

  const errorMessage = keepersError
    ? normalizeApiError(keepersError).message
    : 'Terjadi kesalahan saat mengambil daftar akun penjaga.';

  return (
    <ApplicationLayout
      pageTitle="Penjaga"
      userName={userName}
      userRole={userRole}
      activeNavKey="keepers"
      onNavSelect={handleNavSelect}
    >
      {!isOwner ? (
        <section
          role="alert"
          className="rounded-dialog border border-border bg-surface p-6 text-center"
        >
          <ShieldAlert className="mx-auto h-10 w-10 text-stock-low" aria-hidden="true" />
          <h1 className="mt-3 text-heading-section text-text-primary">
            Halaman Khusus Pemilik Warung
          </h1>
          <p className="mt-1 text-body text-text-secondary">
            Pengelolaan akun penjaga hanya dapat diakses oleh akun dengan peran OWNER.
          </p>
        </section>
      ) : (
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

          <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-heading-page text-text-primary">Kelola Penjaga</h1>
                {isPreviewMode && (
                  <span className="inline-flex items-center rounded-pill bg-primary-soft px-2.5 py-0.5 text-caption text-primary">
                    DATA SIMULASI
                  </span>
                )}
              </div>
              <p className="mt-1 text-body text-text-secondary">
                Tambah, ubah, atau nonaktifkan akun penjaga warung yang bertugas mencatat stok
                masuk dan keluar.
              </p>
            </div>

            <Button type="button" variant="primary" onClick={handleOpenAddModal}>
              <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Tambah Penjaga</span>
            </Button>
          </header>

          {feedback && (
            <div
              role={feedback.type === 'error' ? 'alert' : 'status'}
              aria-live="polite"
              className={`flex items-center justify-between gap-3 rounded-large border px-4 py-3 text-body ${
                feedback.type === 'error'
                  ? 'border-feedback-danger/30 bg-feedback-danger-bg text-feedback-danger'
                  : 'border-feedback-success/30 bg-feedback-success-bg text-feedback-success'
              }`}
            >
              <span>{feedback.text}</span>
              <button
                type="button"
                onClick={() => setFeedback(null)}
                aria-label="Tutup notifikasi"
                className="rounded-control p-1 hover:opacity-75 cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          )}

          {/* Ringkasan status akun penjaga */}
          <section aria-label="Ringkasan akun penjaga">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <button
                type="button"
                onClick={() => {
                  setStatusFilter('all');
                  setCurrentPage(1);
                }}
                className={`rounded-dialog border p-4 text-left transition-colors cursor-pointer ${
                  statusFilter === 'all'
                    ? 'border-primary bg-primary-soft/50'
                    : 'border-border bg-surface hover:bg-surface-subtle'
                }`}
              >
                <p className="text-caption font-semibold text-text-secondary">Total Penjaga</p>
                <p className="mt-1.5 text-heading-page text-text-primary tabular-nums">
                  {summaryCounts.total}
                </p>
                <p className="mt-0.5 text-caption text-text-muted">Seluruh akun terdaftar</p>
              </button>

              <button
                type="button"
                onClick={() => {
                  setStatusFilter('true');
                  setCurrentPage(1);
                }}
                className={`rounded-dialog border p-4 text-left transition-colors cursor-pointer ${
                  statusFilter === 'true'
                    ? 'border-stock-normal bg-stock-normal-bg/40'
                    : 'border-border bg-surface hover:bg-surface-subtle'
                }`}
              >
                <p className="text-caption font-semibold text-stock-normal">Aktif</p>
                <p className="mt-1.5 text-heading-page text-stock-normal tabular-nums">
                  {summaryCounts.active}
                </p>
                <p className="mt-0.5 text-caption text-text-muted">Dapat masuk ke aplikasi</p>
              </button>

              <button
                type="button"
                onClick={() => {
                  setStatusFilter('false');
                  setCurrentPage(1);
                }}
                className={`rounded-dialog border p-4 text-left transition-colors cursor-pointer ${
                  statusFilter === 'false'
                    ? 'border-border-strong bg-surface-subtle'
                    : 'border-border bg-surface hover:bg-surface-subtle'
                }`}
              >
                <p className="text-caption font-semibold text-text-secondary">Nonaktif</p>
                <p className="mt-1.5 text-heading-page text-text-primary tabular-nums">
                  {summaryCounts.inactive}
                </p>
                <p className="mt-0.5 text-caption text-text-muted">Akses masuk diblokir</p>
              </button>
            </div>
          </section>

          {/* Kartu gabungan filter + tabel akun penjaga */}
          <section
            aria-label="Daftar akun penjaga"
            className="overflow-hidden rounded-dialog border border-border bg-surface"
          >
            <div className="border-b border-border bg-surface-subtle/60 p-4 md:p-5">
              <div className="grid grid-cols-1 gap-3 md:grid-cols-12 md:items-end">
                <div className="md:col-span-6">
                  <label
                    htmlFor="keeper-search-input"
                    className="mb-1.5 block text-label text-text-primary"
                  >
                    Cari Penjaga
                  </label>
                  <div className="relative">
                    <Search
                      className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted"
                      aria-hidden="true"
                    />
                    <input
                      id="keeper-search-input"
                      type="search"
                      value={searchQuery}
                      onChange={(event) => {
                        setSearchQuery(event.target.value);
                        setCurrentPage(1);
                      }}
                      placeholder="Cari nama atau email penjaga…"
                      className="h-control w-full rounded-control border border-control-border-accessible bg-surface pl-9 pr-3 text-body text-text-primary placeholder:text-text-muted"
                    />
                  </div>
                </div>

                <div className="md:col-span-4">
                  <SelectField
                    label="Status Akun"
                    name="keeper-status-filter"
                    value={statusFilter}
                    onChange={(event) => {
                      setStatusFilter(event.target.value as KeeperStatusFilter);
                      setCurrentPage(1);
                    }}
                    options={STATUS_FILTER_OPTIONS}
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
                <p className="sr-only">Memuat daftar akun penjaga…</p>
                {[1, 2, 3, 4].map((row) => (
                  <div key={row} className="flex items-center justify-between gap-4 py-4">
                    <div className="space-y-2">
                      <div className="h-4 w-44 animate-pulse rounded-small bg-border" />
                      <div className="h-3 w-56 animate-pulse rounded-small bg-surface-subtle" />
                    </div>
                    <div className="h-6 w-20 animate-pulse rounded-pill bg-border" />
                  </div>
                ))}
              </div>
            ) : effectiveUiState === 'error' ? (
              <div
                role="alert"
                className="flex flex-col items-center justify-between gap-3 p-6 sm:flex-row"
              >
                <p className="text-body text-feedback-danger">{errorMessage}</p>
                <Button type="button" variant="secondary" onClick={() => void mutateKeepers()}>
                  Coba Lagi
                </Button>
              </div>
            ) : displayedKeepers.length === 0 ? (
              <div className="p-8 text-center">
                <Users className="mx-auto h-8 w-8 text-text-muted" aria-hidden="true" />
                <p className="mt-3 text-label text-text-primary">
                  {hasActiveFilter
                    ? 'Tidak ada akun penjaga yang cocok'
                    : 'Belum ada akun penjaga'}
                </p>
                <p className="mt-1 text-caption text-text-secondary">
                  {hasActiveFilter
                    ? 'Ubah kata kunci pencarian atau filter status akun.'
                    : 'Tambahkan akun penjaga agar karyawan warung dapat login dan mencatat stok.'}
                </p>
                <div className="mt-4">
                  {hasActiveFilter ? (
                    <Button type="button" variant="secondary" onClick={handleResetFilters}>
                      Tampilkan Semua
                    </Button>
                  ) : (
                    <Button type="button" variant="primary" onClick={handleOpenAddModal}>
                      Tambah Penjaga
                    </Button>
                  )}
                </div>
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
                          Nama Penjaga
                        </th>
                        <th scope="col" className="px-4 py-3 font-medium">
                          Email Login
                        </th>
                        <th scope="col" className="px-4 py-3 font-medium">
                          Status
                        </th>
                        <th scope="col" className="px-4 py-3 font-medium">
                          Terdaftar
                        </th>
                        <th scope="col" className="px-4 py-3 text-right font-medium">
                          Aksi
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {displayedKeepers.map((keeper, index) => {
                        const rowNumber =
                          ((paginationMeta?.page ?? 1) - 1) *
                            (paginationMeta?.limit ?? KEEPER_PAGE_LIMIT) +
                          index +
                          1;

                        return (
                          <tr key={keeper.id} className="hover:bg-surface-subtle/50">
                            <td className="px-4 py-3.5 text-body text-text-muted tabular-nums">
                              {rowNumber}
                            </td>
                            <td className="px-4 py-3.5">
                              <p className="text-body font-semibold text-text-primary">
                                {keeper.nama}
                              </p>
                              <p className="text-caption text-text-muted">Penjaga Warung</p>
                            </td>
                            <td className="px-4 py-3.5 text-body text-text-secondary">
                              {keeper.email}
                            </td>
                            <td className="px-4 py-3.5">
                              {keeper.aktif ? (
                                <span className="inline-flex items-center gap-1.5 rounded-pill bg-stock-normal-bg px-2.5 py-1 text-caption font-semibold text-stock-normal">
                                  <CircleCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                                  <span>Aktif</span>
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1.5 rounded-pill bg-stock-untracked-bg px-2.5 py-1 text-caption font-semibold text-stock-untracked">
                                  <CircleOff className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                                  <span>Nonaktif</span>
                                </span>
                              )}
                            </td>
                            <td className="px-4 py-3.5 text-caption text-text-secondary">
                              {formatCreatedDate(keeper.dibuat_pada)}
                            </td>
                            <td className="px-4 py-3.5 text-right">
                              <div className="flex justify-end gap-2">
                                <button
                                  type="button"
                                  onClick={() => handleOpenEditModal(keeper)}
                                  className="inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-control border border-control-border-accessible bg-surface px-3 text-caption font-semibold text-text-primary hover:bg-surface-subtle cursor-pointer"
                                >
                                  <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                                  <span>Edit</span>
                                </button>

                                {keeper.aktif ? (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setDeactivateError(null);
                                      setKeeperToDeactivate(keeper);
                                    }}
                                    className="inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-control border border-feedback-danger/40 bg-surface px-3 text-caption font-semibold text-feedback-danger hover:bg-feedback-danger-bg cursor-pointer"
                                  >
                                    <UserX className="h-3.5 w-3.5" aria-hidden="true" />
                                    <span>Nonaktifkan</span>
                                  </button>
                                ) : (
                                  <button
                                    type="button"
                                    disabled={reactivatingId === keeper.id}
                                    onClick={() => void handleReactivateKeeper(keeper)}
                                    className="inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-control bg-primary px-3 text-caption font-semibold text-surface hover:bg-primary-hover disabled:opacity-60 cursor-pointer"
                                  >
                                    <UserCheck className="h-3.5 w-3.5" aria-hidden="true" />
                                    <span>
                                      {reactivatingId === keeper.id ? 'Memproses…' : 'Aktifkan'}
                                    </span>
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

                {/* Kartu Mobile */}
                <ul className="divide-y divide-border md:hidden">
                  {displayedKeepers.map((keeper, index) => (
                    <li key={keeper.id} className="space-y-3 p-4">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="truncate text-body font-semibold text-text-primary">
                            <span className="mr-1.5 text-caption font-normal text-text-muted tabular-nums">
                              #{index + 1}
                            </span>
                            {keeper.nama}
                          </p>
                          <p className="truncate text-caption text-text-secondary">
                            {keeper.email}
                          </p>
                          <p className="mt-0.5 text-[11px] text-text-muted">
                            Terdaftar {formatCreatedDate(keeper.dibuat_pada)}
                          </p>
                        </div>

                        {keeper.aktif ? (
                          <span className="inline-flex shrink-0 items-center gap-1 rounded-pill bg-stock-normal-bg px-2.5 py-1 text-caption font-semibold text-stock-normal">
                            <CircleCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                            <span>Aktif</span>
                          </span>
                        ) : (
                          <span className="inline-flex shrink-0 items-center gap-1 rounded-pill bg-stock-untracked-bg px-2.5 py-1 text-caption font-semibold text-stock-untracked">
                            <CircleOff className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                            <span>Nonaktif</span>
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => handleOpenEditModal(keeper)}
                          className="inline-flex h-9 items-center gap-1.5 rounded-control border border-control-border-accessible bg-surface px-3 text-caption font-semibold text-text-primary hover:bg-surface-subtle cursor-pointer"
                        >
                          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Edit</span>
                        </button>

                        {keeper.aktif ? (
                          <button
                            type="button"
                            onClick={() => {
                              setDeactivateError(null);
                              setKeeperToDeactivate(keeper);
                            }}
                            className="inline-flex h-9 items-center gap-1.5 rounded-control border border-feedback-danger/40 bg-surface px-3 text-caption font-semibold text-feedback-danger hover:bg-feedback-danger-bg cursor-pointer"
                          >
                            <UserX className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Nonaktifkan</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={reactivatingId === keeper.id}
                            onClick={() => void handleReactivateKeeper(keeper)}
                            className="inline-flex h-9 items-center gap-1.5 rounded-control bg-primary px-3 text-caption font-semibold text-surface hover:bg-primary-hover disabled:opacity-60 cursor-pointer"
                          >
                            <UserCheck className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>
                              {reactivatingId === keeper.id ? 'Memproses…' : 'Aktifkan'}
                            </span>
                          </button>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>

                {paginationMeta && paginationMeta.totalPages > 1 && (
                  <div className="flex items-center justify-between border-t border-border bg-surface-subtle/50 px-4 py-3 text-caption text-text-secondary">
                    <span className="tabular-nums">
                      Halaman {paginationMeta.page} dari {paginationMeta.totalPages} (
                      {paginationMeta.totalData} akun)
                    </span>
                    <div className="flex gap-2">
                      <Button
                        type="button"
                        variant="secondary"
                        disabled={paginationMeta.page <= 1}
                        onClick={() => setCurrentPage((prev) => Math.max(1, prev - 1))}
                      >
                        Sebelumnya
                      </Button>
                      <Button
                        type="button"
                        variant="secondary"
                        disabled={paginationMeta.page >= paginationMeta.totalPages}
                        onClick={() =>
                          setCurrentPage((prev) => Math.min(paginationMeta.totalPages, prev + 1))
                        }
                      >
                        Berikutnya
                      </Button>
                    </div>
                  </div>
                )}
              </>
            )}
          </section>
        </div>
      )}

      <KeeperFormModal
        isOpen={isFormOpen}
        mode={formMode}
        initialKeeper={selectedKeeper}
        isSubmitting={isSubmittingForm}
        serverError={formServerError}
        onClearServerError={() => setFormServerError(null)}
        onClose={handleCloseFormModal}
        onSubmit={handleSubmitForm}
      />

      <KeeperDeactivateModal
        isOpen={keeperToDeactivate !== null}
        keeper={keeperToDeactivate}
        isSubmitting={isDeactivating}
        errorMessage={deactivateError}
        onClose={() => {
          if (!isDeactivating) {
            setKeeperToDeactivate(null);
            setDeactivateError(null);
          }
        }}
        onConfirm={handleConfirmDeactivate}
      />
    </ApplicationLayout>
  );
}
