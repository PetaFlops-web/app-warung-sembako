import { useState } from 'react';
import { Pencil, Plus, Trash2, X } from 'lucide-react';
import { ApplicationLayout } from '../../components/layout/ApplicationLayout';
import { NAVIGATION_ITEMS, type NavigationKey } from '../../components/layout/navigationItems';
import { Button } from '../../components/ui/Button';
import type { UserRole } from '../../types/auth';
import type { CategoryItem } from '../../types/category';
import { CATEGORIES_DUMMY_PAYLOAD } from '../../data/mock/categories';
import { CategoryDeleteModal } from './components/CategoryDeleteModal';
import { CategoryFormModal, type CategoryFormMode } from './components/CategoryFormModal';

// Props untuk halaman Data Master Kategori yang menerima peran dan nama pengguna.
export interface CategoryPageProps {
  userRole: UserRole;
  userName: string;
  initialCategories?: readonly CategoryItem[];
  onNavSelect?: (key: NavigationKey) => void;
}

// Halaman pengelolaan kategori produk berbasis data simulasi lokal dan shell ApplicationLayout.
export function CategoryPage({
  userRole,
  userName,
  initialCategories = CATEGORIES_DUMMY_PAYLOAD.data,
  onNavSelect,
}: CategoryPageProps) {
  // State daftar kategori simulasi dan pesan umpan balik aksesibel.
  const [categories, setCategories] = useState<readonly CategoryItem[]>(() => initialCategories);
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);

  // State modal form tambah/edit kategori.
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<CategoryFormMode>('add');
  const [selectedCategory, setSelectedCategory] = useState<CategoryItem | null>(null);

  // State modal konfirmasi hapus kategori (hard delete).
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [categoryToDelete, setCategoryToDelete] = useState<CategoryItem | null>(null);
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
    setIsModalOpen(true);
  };

  // Menutup modal form tanpa mengubah daftar kategori.
  const handleCloseModal = () => {
    setIsModalOpen(false);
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
    setIsDeleteModalOpen(false);
    setDeleteErrorMessage(null);
  };

  // Menghapus kategori dari daftar simulasi lokal khusus untuk peran OWNER.
  const handleConfirmDelete = (category: CategoryItem) => {
    if (!isOwner) {
      return;
    }

    setCategories((prev) => prev.filter((item) => item.id !== category.id));
    setIsDeleteModalOpen(false);
    setCategoryToDelete(null);
    setDeleteErrorMessage(null);
    setFeedbackMessage(
      `Kategori "${category.name}" dihapus dari daftar simulasi lokal (belum terhubung ke backend).`
    );
  };

  // Menyimpan hasil tambah atau edit kategori ke state simulasi lokal.
  const handleSubmitCategory = (nama: string) => {
    // Menjaga agar mutasi simulasi hanya dapat dijalankan oleh OWNER.
    if (!isOwner) {
      return;
    }

    // Menambahkan item kategori baru ke daftar lokal pada mode tambah.
    if (modalMode === 'add') {
      const requestPayload = { nama };
      const newCategory: CategoryItem = {
        id: `sim-cat-${Date.now()}`,
        name: requestPayload.nama,
        createdAt: new Date().toISOString(),
      };

      setCategories((prev) => [...prev, newCategory]);
      setIsModalOpen(false);
      setFeedbackMessage(
        `Kategori "${newCategory.name}" ditambahkan ke daftar simulasi lokal (belum tersimpan ke backend).`
      );
      return;
    }

    // Memperbarui nama kategori terpilih pada daftar lokal untuk mode edit.
    if (selectedCategory) {
      const requestPayload = { nama };

      setCategories((prev) =>
        prev.map((item) => (item.id === selectedCategory.id ? { ...item, name: requestPayload.nama } : item))
      );
      setIsModalOpen(false);
      setFeedbackMessage(
        `Kategori "${requestPayload.nama}" diperbarui pada daftar simulasi lokal (belum tersimpan ke backend).`
      );
    }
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

            {isOwner && categories.length > 0 && (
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

          {isOwner && categories.length > 0 && (
            <div className="md:hidden">
              <Button type="button" variant="primary" fullWidth onClick={handleOpenAddModal}>
                <span className="inline-flex items-center gap-2">
                  <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Tambah Kategori</span>
                </span>
              </Button>
            </div>
          )}

          <div className="rounded-control border border-border bg-primary-soft/60 px-3.5 py-2.5 text-caption text-text-primary">
            <span className="font-semibold text-primary">DATA SIMULASI</span>
            <span className="mx-2 text-text-secondary" aria-hidden="true">
              ·
            </span>
            <span className="text-text-secondary">
              Perubahan kategori bersifat simulasi lokal dan belum tersimpan ke backend.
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

        {categories.length === 0 ? (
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
                  {categories.map((category) => (
                    <tr key={category.id} className="h-table-row">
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
              {categories.map((category) => (
                <li key={category.id} className="flex min-h-table-row items-center justify-between gap-3 px-4 py-3">
                  <span className="min-w-0 truncate text-body text-text-primary">{category.name}</span>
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
            onClose={handleCloseModal}
            onSubmit={handleSubmitCategory}
          />
          <CategoryDeleteModal
            isOpen={isDeleteModalOpen}
            category={categoryToDelete}
            errorMessage={deleteErrorMessage}
            onClose={handleCloseDeleteModal}
            onConfirm={handleConfirmDelete}
          />
        </>
      )}
    </ApplicationLayout>
  );
}
