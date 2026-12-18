import { useState } from 'react';
import useSWR, { useSWRConfig } from 'swr';
import { Pencil, Plus, Trash2, X } from 'lucide-react';
import { normalizeApiError } from '../../api/client';
import { ApplicationLayout } from '../../components/layout/ApplicationLayout';
import { NAVIGATION_ITEMS, type NavigationKey } from '../../components/layout/navigationItems';
import { Button } from '../../components/ui/Button';
import {
  createCategory,
  deleteCategory,
  getCategories,
  updateCategory,
} from '../../services/category.service';
import type { UserRole } from '../../types/auth';
import type { CategoryItem } from '../../types/category';
import { CategoryDeleteModal } from './CategoryDeleteModal';
import { CategoryFormModal, type CategoryFormMode } from './CategoryFormModal';

const CATEGORY_LIST_PARAMS = { halaman: 1, limit: 100 } as const;
const CATEGORY_SWR_KEY = ['categories', CATEGORY_LIST_PARAMS] as const;

// Props untuk halaman Data Master Kategori yang menerima peran dan nama pengguna.
export interface CategoryPageProps {
  userRole: UserRole;
  userName: string;
  onNavSelect?: (key: NavigationKey) => void;
}

// Halaman pengelolaan kategori produk yang terhubung ke backend melalui SWR dan Category Service.
export function CategoryPage({ userRole, userName, onNavSelect }: CategoryPageProps) {
  const { mutate: globalMutate } = useSWRConfig();
  const { data, error, isLoading, mutate } = useSWR(CATEGORY_SWR_KEY, () =>
    getCategories(CATEGORY_LIST_PARAMS),
  );

  const categories = data?.items ?? [];
  const meta = data?.meta;

  // State pesan umpan balik aksesibel pada halaman.
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);

  // State modal form tambah/edit kategori.
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<CategoryFormMode>('add');
  const [selectedCategory, setSelectedCategory] = useState<CategoryItem | null>(null);
  const [isSubmittingForm, setIsSubmittingForm] = useState(false);
  const [formServerError, setFormServerError] = useState<string | null>(null);

  // State modal konfirmasi hapus kategori (hard delete).
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [categoryToDelete, setCategoryToDelete] = useState<CategoryItem | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteErrorMessage, setDeleteErrorMessage] = useState<string | null>(null);

  const isOwner = userRole === 'OWNER';

  // Membuka modal tambah kategori khusus untuk peran OWNER.
  const handleOpenAddModal = () => {
    // Menjaga agar peran selain OWNER tidak dapat membuka form pengelolaan.
    if (!isOwner) {
      return;
    }

    setModalMode('add');
    setSelectedCategory(null);
    setFormServerError(null);
    setIsModalOpen(true);
  };

  // Membuka modal edit kategori dengan data terpilih khusus untuk peran OWNER.
  const handleOpenEditModal = (category: CategoryItem) => {
    // Menjaga agar peran selain OWNER tidak dapat membuka form pengelolaan.
    if (!isOwner) {
      return;
    }

    setModalMode('edit');
    setSelectedCategory(category);
    setFormServerError(null);
    setIsModalOpen(true);
  };

  // Menutup modal form tanpa mengubah daftar kategori.
  const handleCloseModal = () => {
    if (isSubmittingForm) {
      return;
    }
    setIsModalOpen(false);
    setFormServerError(null);
  };

  // Membuka modal konfirmasi hapus kategori khusus untuk peran OWNER.
  const handleOpenDeleteModal = (category: CategoryItem) => {
    if (!isOwner) {
      return;
    }

    setCategoryToDelete(category);
    setDeleteErrorMessage(null);
    setIsDeleteModalOpen(true);
  };

  // Menutup modal konfirmasi hapus kategori dan membersihkan pesan error.
  const handleCloseDeleteModal = () => {
    if (isDeleting) {
      return;
    }
    setIsDeleteModalOpen(false);
    setDeleteErrorMessage(null);
  };

  // Merevalidasi cache SWR tanpa menimpa status sukses transaksi mutasi apabila revalidasi gagal.
  const revalidateCategoriesSafely = async (successText: string) => {
    try {
      await mutate();
      await globalMutate(
        (key) =>
          Array.isArray(key) &&
          (key[0] === 'products' || key[0] === 'product' || key[0] === 'restock-list'),
        undefined,
        { revalidate: true },
      );
      setFeedbackMessage(successText);
    } catch {
      setFeedbackMessage(`${successText} Daftar kategori belum dapat disegarkan ulang.`);
    }
  };

  // Menghapus kategori di backend khusus untuk peran OWNER.
  const handleConfirmDelete = async (category: CategoryItem) => {
    if (!isOwner || isDeleting) {
      return;
    }

    setIsDeleting(true);
    setDeleteErrorMessage(null);

    try {
      await deleteCategory(category.id);
    } catch (err) {
      const apiError = normalizeApiError(err);
      setDeleteErrorMessage(apiError.message);
      setIsDeleting(false);
      return;
    }

    setIsDeleting(false);
    setIsDeleteModalOpen(false);
    setCategoryToDelete(null);
    setDeleteErrorMessage(null);
    await revalidateCategoriesSafely(`Kategori "${category.name}" berhasil dihapus.`);
  };

  // Menyimpan hasil tambah atau edit kategori ke backend.
  const handleSubmitCategory = async (nama: string) => {
    // Menjaga agar mutasi hanya dapat dijalankan oleh OWNER.
    if (!isOwner || isSubmittingForm) {
      return;
    }

    setIsSubmittingForm(true);
    setFormServerError(null);

    try {
      if (modalMode === 'add') {
        const created = await createCategory(nama);
        setIsSubmittingForm(false);
        setIsModalOpen(false);
        await revalidateCategoriesSafely(`Kategori "${created.name}" berhasil ditambahkan.`);
        return;
      }

      if (selectedCategory) {
        const updated = await updateCategory(selectedCategory.id, nama);
        setIsSubmittingForm(false);
        setIsModalOpen(false);
        await revalidateCategoriesSafely(`Kategori "${updated.name}" berhasil diperbarui.`);
        return;
      }
    } catch (err) {
      const apiError = normalizeApiError(err);
      setFormServerError(apiError.message);
      setIsSubmittingForm(false);
      return;
    }

    setIsSubmittingForm(false);
  };

  // Menangani pemilihan menu navigasi pada shell selama mode pratinjau tanpa router.
  const handleNavSelect = (key: NavigationKey) => {
    if (onNavSelect) {
      onNavSelect(key);
      return;
    }
    // Mengabaikan aksi ketika pengguna memilih menu Kategori yang sedang aktif.
    if (key === 'categories') {
      return;
    }

    const targetItem = NAVIGATION_ITEMS.find((item) => item.key === key);
    const targetLabel = targetItem ? targetItem.label : key;
    setFeedbackMessage(`Simulasi: navigasi ke menu "${targetLabel}" belum dihubungkan ke router.`);
  };

  return (
    <ApplicationLayout
      pageTitle="Kategori"
      userName={userName}
      userRole={userRole}
      activeNavKey="categories"
      onNavSelect={handleNavSelect}
    >
      <div className="space-y-6">
        <section aria-labelledby="category-page-title" className="space-y-4">
          <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
            <div>
              <h1 id="category-page-title" className="text-heading-1 text-text-primary">
                Kategori
              </h1>
              <p className="mt-1 text-body text-text-secondary">Kelola kategori untuk mengelompokkan produk warung.</p>
            </div>

            {isOwner && !isLoading && !error && categories.length > 0 && (
              <div className="hidden md:block">
                <Button type="button" variant="primary" onClick={handleOpenAddModal}>
                  <span className="inline-flex items-center gap-2">
                    <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>Tambah Kategori</span>
                  </span>
                </Button>
              </div>
            )}
          </div>

          {isOwner && !isLoading && !error && categories.length > 0 && (
            <div className="md:hidden">
              <Button type="button" variant="primary" fullWidth onClick={handleOpenAddModal}>
                <span className="inline-flex items-center gap-2">
                  <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Tambah Kategori</span>
                </span>
              </Button>
            </div>
          )}

          {meta && meta.totalPages > 1 && (
            <div className="rounded-control border border-border bg-primary-soft/60 px-3.5 py-2.5 text-caption text-text-primary">
              Menampilkan halaman {meta.page} dari {meta.totalPages} ({categories.length} dari {meta.totalData}{' '}
              kategori). Halaman berikutnya belum dimuat.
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
        </section>

        {isLoading ? (
          <section
            aria-label="Memuat daftar kategori"
            aria-busy="true"
            className="rounded-dialog border border-border bg-surface px-6 py-12 text-center text-body text-text-secondary"
          >
            Memuat daftar kategori...
          </section>
        ) : error ? (
          <section
            role="alert"
            className="rounded-dialog border border-feedback-danger/30 bg-feedback-danger-bg px-6 py-8 text-center"
          >
            <h2 className="text-heading-3 text-feedback-danger">Gagal memuat kategori</h2>
            <p className="mt-1 text-body text-feedback-danger">{normalizeApiError(error).message}</p>
            <div className="mt-4">
              <Button type="button" variant="secondary" onClick={() => void mutate()}>
                Coba Lagi
              </Button>
            </div>
          </section>
        ) : categories.length === 0 ? (
          <section
            aria-label="Status daftar kategori kosong"
            className="rounded-dialog border border-border bg-surface px-6 py-12 text-center"
          >
            <h2 className="text-heading-3 text-text-primary">Belum ada kategori</h2>
            <p className="mt-1 text-body text-text-secondary">Kategori produk belum tersedia.</p>
            {isOwner && (
              <div className="mt-5">
                <Button type="button" variant="primary" onClick={handleOpenAddModal}>
                  <span className="inline-flex items-center gap-2">
                    <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>Tambah Kategori</span>
                  </span>
                </Button>
              </div>
            )}
          </section>
        ) : (
          <section aria-label="Daftar kategori produk">
            <div className="hidden overflow-x-auto rounded-dialog border border-border bg-surface md:block">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="border-b border-border text-caption text-text-secondary">
                    <th scope="col" className="w-12 px-4 py-3 font-medium">
                      No.
                    </th>
                    <th scope="col" className="px-6 py-3 font-medium">
                      Nama Kategori
                    </th>
                    {isOwner && (
                      <th scope="col" className="px-6 py-3 text-right font-medium">
                        Aksi
                      </th>
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {categories.map((category, index) => (
                    <tr key={category.id} className="h-table-row">
                      <td className="w-12 px-4 py-3 text-body text-text-muted tabular-nums">{index + 1}</td>
                      <td className="px-6 py-3 text-body text-text-primary">{category.name}</td>
                      {isOwner && (
                        <td className="px-6 py-3 text-right">
                          <div className="inline-flex items-center justify-end gap-2">
                            <Button type="button" variant="secondary" onClick={() => handleOpenEditModal(category)}>
                              <span className="inline-flex items-center gap-1.5">
                                <Pencil className="h-4 w-4 shrink-0" aria-hidden="true" />
                                <span>Edit</span>
                              </span>
                            </Button>
                            <Button type="button" variant="danger" onClick={() => handleOpenDeleteModal(category)}>
                              <span className="inline-flex items-center gap-1.5">
                                <Trash2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                                <span>Hapus</span>
                              </span>
                            </Button>
                          </div>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <ul className="divide-y divide-border rounded-dialog border border-border bg-surface md:hidden">
              {categories.map((category, index) => (
                <li key={category.id} className="flex min-h-table-row items-center justify-between gap-3 px-4 py-3">
                  <span className="min-w-0 truncate text-body text-text-primary">
                    <span className="mr-1.5 text-caption text-text-muted tabular-nums">#{index + 1}</span>
                    {category.name}
                  </span>
                  {isOwner && (
                    <div className="flex shrink-0 items-center gap-2">
                      <Button
                        type="button"
                        variant="secondary"
                        onClick={() => handleOpenEditModal(category)}
                        aria-label={`Edit kategori ${category.name}`}
                      >
                        <span className="inline-flex items-center gap-1.5">
                          <Pencil className="h-4 w-4 shrink-0" aria-hidden="true" />
                          <span>Edit</span>
                        </span>
                      </Button>
                      <Button
                        type="button"
                        variant="danger"
                        onClick={() => handleOpenDeleteModal(category)}
                        aria-label={`Hapus kategori ${category.name}`}
                      >
                        <span className="inline-flex items-center gap-1.5">
                          <Trash2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                          <span>Hapus</span>
                        </span>
                      </Button>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>

      {isOwner && (
        <>
          <CategoryFormModal
            isOpen={isModalOpen}
            mode={modalMode}
            initialCategory={selectedCategory}
            existingCategories={categories}
            isSubmitting={isSubmittingForm}
            serverError={formServerError}
            onClearServerError={() => setFormServerError(null)}
            onClose={handleCloseModal}
            onSubmit={handleSubmitCategory}
          />
          <CategoryDeleteModal
            isOpen={isDeleteModalOpen}
            category={categoryToDelete}
            errorMessage={deleteErrorMessage}
            isDeleting={isDeleting}
            onClose={handleCloseDeleteModal}
            onConfirm={handleConfirmDelete}
          />
        </>
      )}
    </ApplicationLayout>
  );
}
