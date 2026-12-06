import { useState } from 'react';
import { ApplicationLayout } from '../../components/layout/ApplicationLayout';
import {
  NAVIGATION_ITEMS,
  type NavigationKey,
  type UserRole,
} from '../../components/layout/navigationItems';
import { Button } from '../../components/ui/Button';
import {
  CATEGORIES_DUMMY_PAYLOAD,
  type CategoryItem,
} from './categoriesDummyData';
import {
  CategoryFormModal,
  type CategoryFormMode,
} from './CategoryFormModal';

// Props untuk halaman Data Master Kategori yang menerima peran dan nama pengguna.
export interface CategoryPageProps {
  userRole: UserRole;
  userName: string;
  initialCategories?: readonly CategoryItem[];
}

// Halaman pengelolaan kategori produk berbasis data simulasi lokal dan shell ApplicationLayout.
export function CategoryPage({
  userRole,
  userName,
  initialCategories = CATEGORIES_DUMMY_PAYLOAD.data,
}: CategoryPageProps) {
  // State daftar kategori simulasi dan pesan umpan balik aksesibel.
  const [categories, setCategories] = useState<readonly CategoryItem[]>(
    () => initialCategories,
  );
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);

  // State modal form tambah/edit kategori.
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<CategoryFormMode>('add');
  const [selectedCategory, setSelectedCategory] = useState<CategoryItem | null>(
    null,
  );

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
        `Kategori "${newCategory.name}" ditambahkan ke daftar simulasi lokal (belum tersimpan ke backend).`,
      );
      return;
    }

    // Memperbarui nama kategori terpilih pada daftar lokal untuk mode edit.
    if (selectedCategory) {
      const requestPayload = { nama };

      setCategories((prev) =>
        prev.map((item) =>
          item.id === selectedCategory.id
            ? { ...item, name: requestPayload.nama }
            : item,
        ),
      );
      setIsModalOpen(false);
      setFeedbackMessage(
        `Kategori "${requestPayload.nama}" diperbarui pada daftar simulasi lokal (belum tersimpan ke backend).`,
      );
    }
  };

  // Menangani pemilihan menu navigasi pada shell selama mode pratinjau tanpa router.
  const handleNavSelect = (key: NavigationKey) => {
    // Mengabaikan aksi ketika pengguna memilih menu Kategori yang sedang aktif.
    if (key === 'categories') {
      return;
    }

    const targetItem = NAVIGATION_ITEMS.find((item) => item.key === key);
    const targetLabel = targetItem ? targetItem.label : key;
    setFeedbackMessage(
      `Simulasi: navigasi ke menu "${targetLabel}" belum dihubungkan ke router.`,
    );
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
              <h1 id="category-page-title" className="text-heading-1 text-main-text">
                Kategori
              </h1>
              <p className="mt-1 text-body text-secondary-text">
                Kelola kategori untuk mengelompokkan produk warung.
              </p>
            </div>

            {isOwner && categories.length > 0 && (
              <div className="hidden md:block">
                <Button
                  type="button"
                  variant="primary"
                  onClick={handleOpenAddModal}
                >
                  Tambah Kategori
                </Button>
              </div>
            )}
          </div>

          {isOwner && categories.length > 0 && (
            <div className="md:hidden">
              <Button
                type="button"
                variant="primary"
                fullWidth
                onClick={handleOpenAddModal}
              >
                Tambah Kategori
              </Button>
            </div>
          )}

          <div className="rounded-control border border-border bg-primary-soft/60 px-3.5 py-2.5 text-caption text-main-text">
            <span className="font-semibold text-primary">DATA SIMULASI</span>
            <span className="mx-2 text-secondary-text" aria-hidden="true">
              ·
            </span>
            <span className="text-secondary-text">
              Perubahan kategori bersifat simulasi lokal dan belum tersimpan ke
              backend.
            </span>
          </div>

          {feedbackMessage && (
            <div
              role="status"
              aria-live="polite"
              className="flex items-center justify-between gap-3 rounded-control border border-border bg-surface px-4 py-3 text-body text-main-text"
            >
              <span>{feedbackMessage}</span>
              <button
                type="button"
                onClick={() => setFeedbackMessage(null)}
                className="shrink-0 text-caption font-semibold text-primary hover:underline cursor-pointer"
              >
                Tutup
              </button>
            </div>
          )}
        </section>

        {categories.length === 0 ? (
          <section
            aria-label="Status daftar kategori kosong"
            className="rounded-dialog border border-border bg-surface px-6 py-12 text-center"
          >
            <h2 className="text-heading-3 text-main-text">Belum ada kategori</h2>
            <p className="mt-1 text-body text-secondary-text">
              Kategori produk belum tersedia.
            </p>
            {isOwner && (
              <div className="mt-5">
                <Button
                  type="button"
                  variant="primary"
                  onClick={handleOpenAddModal}
                >
                  Tambah Kategori
                </Button>
              </div>
            )}
          </section>
        ) : (
          <section aria-label="Daftar kategori produk">
            <div className="hidden overflow-x-auto rounded-dialog border border-border bg-surface md:block">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="border-b border-border text-caption text-secondary-text">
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
                      <td className="px-6 py-3 text-body text-main-text">
                        {category.name}
                      </td>
                      {isOwner && (
                        <td className="px-6 py-3 text-right">
                          <Button
                            type="button"
                            variant="secondary"
                            onClick={() => handleOpenEditModal(category)}
                          >
                            Edit
                          </Button>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <ul className="divide-y divide-border rounded-dialog border border-border bg-surface md:hidden">
              {categories.map((category) => (
                <li
                  key={category.id}
                  className="flex min-h-table-row items-center justify-between gap-3 px-4 py-3"
                >
                  <span className="min-w-0 truncate text-body text-main-text">
                    {category.name}
                  </span>
                  {isOwner && (
                    <Button
                      type="button"
                      variant="secondary"
                      onClick={() => handleOpenEditModal(category)}
                      className="shrink-0"
                    >
                      Edit
                    </Button>
                  )}
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>

      {isOwner && (
        <CategoryFormModal
          isOpen={isModalOpen}
          mode={modalMode}
          initialCategory={selectedCategory}
          existingCategories={categories}
          onClose={handleCloseModal}
          onSubmit={handleSubmitCategory}
        />
      )}
    </ApplicationLayout>
  );
}
