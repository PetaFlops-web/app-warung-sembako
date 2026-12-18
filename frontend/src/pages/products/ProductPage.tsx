import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import useSWR, { useSWRConfig } from 'swr';
import { Eye, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { normalizeApiError } from '../../api/client';
import { ApplicationLayout } from '../../components/layout/ApplicationLayout';
import { NAVIGATION_ITEMS, type NavigationKey } from '../../components/layout/navigationItems';
import { Button } from '../../components/ui/Button';
import { SelectField } from '../../components/ui/SelectField';
import { TextField } from '../../components/ui/TextField';
import { CATEGORIES_DUMMY_PAYLOAD } from '../../data/mock/categories';
import { PRODUCTS_DUMMY_PAYLOAD } from '../../data/mock/products';
import { getCategories } from '../../services/category.service';
import {
  createProduct,
  deleteProduct,
  getProductById,
  getProducts,
  updateProduct,
} from '../../services/product.service';
import type { UserRole } from '../../types/auth';
import type { GetProductsParams, ProductItem, StockStatus } from '../../types/product';
import { formatRupiah } from '../../utils/format';
import {
  computeStockStatus,
  formatStockQuantity,
  getStockBadgeInfo,
  STOCK_STATUS_LABELS,
} from '../../utils/stock';
import { ProductDeleteModal } from './ProductDeleteModal';
import { ProductDetailView } from './ProductDetailView';
import { ProductFormView, type ProductFormSubmitValues } from './ProductFormView';

export type ProductPageViewMode = 'list' | 'detail' | 'add' | 'edit';
export type ProductListUiState = 'ready' | 'loading' | 'error';
export type StockStatusFilter = 'ALL' | StockStatus;

export interface ProductToastState {
  type: 'success' | 'error';
  title: string;
  message: string;
}

export interface ProductPageProps {
  userRole: UserRole;
  userName: string;
  initialProducts?: readonly ProductItem[];
  initialListState?: ProductListUiState;
  onNavSelect?: (key: NavigationKey) => void;
}

const PRODUCT_PAGE_LIMIT = 20;
const CATEGORY_DROPDOWN_PARAMS = { halaman: 1, limit: 100 } as const;
const CATEGORY_DROPDOWN_SWR_KEY = ['categories', CATEGORY_DROPDOWN_PARAMS] as const;

const STATUS_FILTER_OPTIONS: readonly {
  value: StockStatusFilter;
  label: string;
}[] = [
  { value: 'ALL', label: 'Semua' },
  { value: 'NORMAL', label: 'Normal' },
  { value: 'LOW', label: 'Menipis' },
  { value: 'OUT_OF_STOCK', label: 'Habis' },
];

// Halaman Data Master Produk yang terhubung ke backend melalui SWR dan Product Service.
export function ProductPage({
  userRole,
  userName,
  initialProducts,
  initialListState,
  onNavSelect,
}: ProductPageProps) {
  const isOwner = userRole === 'OWNER';
  // Mode preview DEV aktif hanya ketika props simulasi diberikan eksplisit oleh App.tsx.
  const isPreviewMode = initialProducts !== undefined || initialListState !== undefined;
  const { mutate: globalMutate } = useSWRConfig();

  // State khusus mode DEV preview agar tidak memanggil backend saat ?preview=products dibuka.
  const [previewProducts, setPreviewProducts] = useState<readonly ProductItem[]>(
    () => initialProducts ?? PRODUCTS_DUMMY_PAYLOAD.data,
  );
  const [deletedPreviewIds, setDeletedPreviewIds] = useState<readonly string[]>([]);
  const [previewListState, setPreviewListState] = useState<ProductListUiState>(
    initialListState ?? 'ready',
  );

  // State navigasi tampilan internal, pencarian, filter, dan pagination.
  const [viewMode, setViewMode] = useState<ProductPageViewMode>('list');
  const [selectedProductId, setSelectedProductId] = useState<string | null>(null);
  const [searchInput, setSearchInput] = useState('');
  const [appliedSearchQuery, setAppliedSearchQuery] = useState('');
  const [selectedCategoryId, setSelectedCategoryId] = useState('');
  const [selectedStatusFilter, setSelectedStatusFilter] = useState<StockStatusFilter>('ALL');
  const [currentPage, setCurrentPage] = useState(1);

  // State modal hapus, status proses mutasi, error form/modal, dan notifikasi toast.
  const [productToDelete, setProductToDelete] = useState<ProductItem | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formServerError, setFormServerError] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteErrorMessage, setDeleteErrorMessage] = useState<string | null>(null);
  const [toast, setToast] = useState<ProductToastState | null>(null);
  const [navNotice, setNavNotice] = useState<string | null>(null);

  const createdObjectUrlsRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    const urls = createdObjectUrlsRef.current;
    return () => {
      urls.forEach((url) => URL.revokeObjectURL(url));
      urls.clear();
    };
  }, []);

  useEffect(() => {
    if (!toast) {
      return;
    }

    const timer = window.setTimeout(() => {
      setToast(null);
    }, 5000);

    return () => {
      window.clearTimeout(timer);
    };
  }, [toast]);

  // Menunda request pencarian 300ms saat mengetik dan mereset pagination ke halaman 1.
  useEffect(() => {
    if (searchInput === appliedSearchQuery) {
      return;
    }

    const timer = window.setTimeout(() => {
      setAppliedSearchQuery(searchInput);
      setCurrentPage(1);
    }, 300);

    return () => {
      window.clearTimeout(timer);
    };
  }, [searchInput, appliedSearchQuery]);

  // Mengambil daftar kategori dari Category Service menggunakan cache key yang sama dengan CategoryPage.
  const { data: categoriesData } = useSWR(
    !isPreviewMode ? CATEGORY_DROPDOWN_SWR_KEY : null,
    () => getCategories(CATEGORY_DROPDOWN_PARAMS),
  );

  const categories = useMemo(
    () => (isPreviewMode ? CATEGORIES_DUMMY_PAYLOAD.data : (categoriesData?.items ?? [])),
    [isPreviewMode, categoriesData],
  );

  const listQueryParams: GetProductsParams = useMemo(
    () => ({
      q: appliedSearchQuery.trim() || undefined,
      id_kategori: selectedCategoryId || undefined,
      status_stok: selectedStatusFilter !== 'ALL' ? selectedStatusFilter : undefined,
      aktif: 'true',
      sort: 'nama',
      halaman: currentPage,
      limit: PRODUCT_PAGE_LIMIT,
    }),
    [appliedSearchQuery, selectedCategoryId, selectedStatusFilter, currentPage],
  );

  // Menyertakan userRole pada cache key agar data sensitif OWNER (seperti harga_beli) tidak bocor ke sesi KEEPER.
  const productListSwrKey = !isPreviewMode ? (['products', userRole, listQueryParams] as const) : null;

  const {
    data: listData,
    error: listError,
    isLoading: isApiListLoading,
    mutate: mutateList,
  } = useSWR(productListSwrKey, ([, , params]) => getProducts(params));

  const productDetailSwrKey =
    !isPreviewMode && selectedProductId && (viewMode === 'detail' || viewMode === 'edit')
      ? (['product', userRole, selectedProductId] as const)
      : null;

  const {
    data: detailData,
    error: detailError,
    isLoading: isDetailLoading,
    mutate: mutateDetail,
  } = useSWR(productDetailSwrKey, ([, , id]) => getProductById(id));

  // Data produk lokal untuk mode DEV preview.
  const activePreviewProducts = useMemo(() => {
    const deletedSet = new Set(deletedPreviewIds);
    return previewProducts.filter((item) => !deletedSet.has(item.id));
  }, [previewProducts, deletedPreviewIds]);

  const filteredPreviewProducts = useMemo(() => {
    const normalizedQuery = appliedSearchQuery.trim().toLowerCase();

    return activePreviewProducts.filter((product) => {
      if (normalizedQuery.length > 0 && !product.nama.toLowerCase().includes(normalizedQuery)) {
        return false;
      }

      if (selectedCategoryId && product.kategori.id !== selectedCategoryId) {
        return false;
      }

      if (selectedStatusFilter !== 'ALL' && product.status_stok !== selectedStatusFilter) {
        return false;
      }

      return true;
    });
  }, [activePreviewProducts, appliedSearchQuery, selectedCategoryId, selectedStatusFilter]);

  const displayedProducts = isPreviewMode ? filteredPreviewProducts : (listData?.items ?? []);
  const paginationMeta = isPreviewMode ? null : (listData?.meta ?? null);

  const effectiveListState: ProductListUiState = isPreviewMode
    ? previewListState
    : isApiListLoading && !listData
      ? 'loading'
      : listError
        ? 'error'
        : 'ready';

  const selectedProduct = useMemo(() => {
    if (isPreviewMode) {
      return activePreviewProducts.find((item) => item.id === selectedProductId) ?? null;
    }
    return detailData ?? listData?.items.find((item) => item.id === selectedProductId) ?? null;
  }, [isPreviewMode, activePreviewProducts, selectedProductId, detailData, listData]);

  const hasActiveFilter =
    appliedSearchQuery.trim().length > 0 || selectedCategoryId !== '' || selectedStatusFilter !== 'ALL';

  const handleSearchSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setAppliedSearchQuery(searchInput);
    setCurrentPage(1);
  };

  const handleCategoryFilterChange = (categoryId: string) => {
    setSelectedCategoryId(categoryId);
    setCurrentPage(1);
  };

  const handleStatusFilterChange = (status: StockStatusFilter) => {
    setSelectedStatusFilter(status);
    setCurrentPage(1);
  };

  const handleResetFilters = () => {
    setSearchInput('');
    setAppliedSearchQuery('');
    setSelectedCategoryId('');
    setSelectedStatusFilter('ALL');
    setCurrentPage(1);
  };

  const handleRetryLoad = () => {
    if (isPreviewMode) {
      setPreviewListState('ready');
      return;
    }
    void mutateList();
  };

  const handleOpenDetail = (product: ProductItem) => {
    setSelectedProductId(product.id);
    setViewMode('detail');
    setNavNotice(null);
  };

  const handleOpenAdd = () => {
    if (!isOwner) {
      return;
    }

    setSelectedProductId(null);
    setFormServerError(null);
    setViewMode('add');
    setNavNotice(null);
  };

  const handleOpenEdit = (product: ProductItem) => {
    if (!isOwner) {
      return;
    }

    setSelectedProductId(product.id);
    setFormServerError(null);
    setViewMode('edit');
    setNavNotice(null);
  };

  const handleOpenDeleteModal = (product: ProductItem) => {
    if (!isOwner) {
      return;
    }

    setDeleteErrorMessage(null);
    setProductToDelete(product);
  };

  const handleCloseDeleteModal = () => {
    if (isDeleting) {
      return;
    }
    setDeleteErrorMessage(null);
    setProductToDelete(null);
  };

  // Merevalidasi seluruh cache list dan detail produk tanpa menimpa status sukses mutasi jika gagal.
  const revalidateProductCachesSafely = async (successTitle: string, successMessage: string) => {
    try {
      await globalMutate(
        (key) =>
          Array.isArray(key) &&
          (key[0] === 'products' ||
            key[0] === 'product' ||
            key[0] === 'restock-list' ||
            key[0] === 'stock-summary' ||
            key[0] === 'stock-movements'),
        undefined,
        { revalidate: true },
      );
      setToast({
        type: 'success',
        title: successTitle,
        message: successMessage,
      });
    } catch {
      setToast({
        type: 'success',
        title: successTitle,
        message: `${successMessage} Daftar produk belum dapat disegarkan ulang.`,
      });
    }
  };

  // Menangani simpan form tambah dan edit produk pada mode API maupun mode DEV preview.
  const handleFormSubmit = async (values: ProductFormSubmitValues) => {
    if (!isOwner || isSubmitting) {
      return;
    }

    if (isPreviewMode) {
      const category = categories.find((cat) => cat.id === values.kategoriId);
      if (!category) {
        setToast({
          type: 'error',
          title: 'Gagal',
          message: 'Produk belum tersimpan. Coba lagi.',
        });
        return;
      }

      const nowIso = new Date().toISOString();

      if (viewMode === 'add') {
        const initialStock = values.jenisPersediaan === 'non-fisik' ? 0 : (values.stokAwal ?? 0);
        const stockStatus = computeStockStatus(initialStock, values.stokMinimum, values.jenisPersediaan);

        if (values.gambarPreviewUrl) {
          createdObjectUrlsRef.current.add(values.gambarPreviewUrl);
        }

        const newProduct: ProductItem = {
          id: `sim-prod-${Date.now()}`,
          nama: values.nama,
          kategori: { id: category.id, nama: category.name },
          satuan: values.satuan,
          ...(values.pemasok !== undefined ? { pemasok: values.pemasok } : {}),
          ...(values.hargaBeli !== undefined ? { harga_beli: values.hargaBeli } : {}),
          harga_jual: values.hargaJual,
          jumlah_stok: initialStock,
          stok_minimum: values.jenisPersediaan === 'non-fisik' ? 0 : values.stokMinimum,
          status_stok: stockStatus,
          status_stok_label: stockStatus === null ? null : STOCK_STATUS_LABELS[stockStatus],
          jenis_persediaan: values.jenisPersediaan,
          gambar_id: values.gambarFileName ? `sim-img-${Date.now()}` : null,
          gambar_url: values.gambarPreviewUrl ?? null,
          aktif: true,
          dibuat_pada: nowIso,
          diperbarui_pada: nowIso,
        };

        setPreviewProducts((prev) => [newProduct, ...prev]);
        setViewMode('list');
        setToast({
          type: 'success',
          title: 'Berhasil',
          message: 'Produk berhasil ditambahkan.',
        });
        return;
      }

      if (viewMode === 'edit' && selectedProduct) {
        const nextMinStock = values.jenisPersediaan === 'non-fisik' ? 0 : values.stokMinimum;
        const nextStatus = computeStockStatus(selectedProduct.jumlah_stok, nextMinStock, values.jenisPersediaan);

        setPreviewProducts((prev) =>
          prev.map((item) =>
            item.id === selectedProduct.id
              ? {
                  ...item,
                  nama: values.nama,
                  kategori: { id: category.id, nama: category.name },
                  satuan: values.satuan,
                  ...(values.pemasok !== undefined ? { pemasok: values.pemasok } : {}),
                  ...(values.hargaBeli !== undefined ? { harga_beli: values.hargaBeli } : {}),
                  harga_jual: values.hargaJual,
                  jenis_persediaan: values.jenisPersediaan,
                  stok_minimum: nextMinStock,
                  status_stok: nextStatus,
                  status_stok_label: nextStatus === null ? null : STOCK_STATUS_LABELS[nextStatus],
                  diperbarui_pada: nowIso,
                }
              : item,
          ),
        );
        setViewMode('detail');
        setToast({
          type: 'success',
          title: 'Berhasil',
          message: 'Perubahan produk tersimpan.',
        });
      }
      return;
    }

    setIsSubmitting(true);
    setFormServerError(null);

    try {
      if (viewMode === 'add') {
        if (values.hargaBeli === undefined) {
          setIsSubmitting(false);
          setFormServerError('Harga beli wajib diisi.');
          return;
        }

        const created = await createProduct({
          nama: values.nama,
          id_kategori: values.kategoriId,
          satuan: values.satuan,
          pemasok: values.pemasok,
          harga_beli: values.hargaBeli,
          harga_jual: values.hargaJual,
          stok_minimum: values.jenisPersediaan === 'non-fisik' ? 0 : values.stokMinimum,
          jenis_persediaan: values.jenisPersediaan,
          jumlah_stok_awal: values.jenisPersediaan === 'fisik' ? values.stokAwal : undefined,
          gambarFile: values.gambarFile,
        });

        setIsSubmitting(false);
        setViewMode('list');
        setCurrentPage(1);
        await revalidateProductCachesSafely('Berhasil', `Produk "${created.nama}" berhasil ditambahkan.`);
        return;
      }

      if (viewMode === 'edit' && selectedProduct) {
        const updated = await updateProduct(selectedProduct.id, {
          nama: values.nama,
          id_kategori: values.kategoriId,
          satuan: values.satuan,
          pemasok: values.pemasok,
          harga_beli: values.hargaBeli,
          harga_jual: values.hargaJual,
          jenis_persediaan: values.jenisPersediaan,
          stok_minimum: values.jenisPersediaan === 'non-fisik' ? 0 : values.stokMinimum,
        });

        setIsSubmitting(false);
        setViewMode('detail');
        await revalidateProductCachesSafely('Berhasil', `Perubahan produk "${updated.nama}" tersimpan.`);
        return;
      }
    } catch (error) {
      const apiError = normalizeApiError(error);
      setFormServerError(apiError.message);
      setIsSubmitting(false);
      return;
    }

    setIsSubmitting(false);
  };

  // Menjalankan soft delete produk pada backend (HTTP 204) atau state lokal saat DEV preview.
  const handleConfirmDelete = async () => {
    if (!isOwner || !productToDelete || isDeleting) {
      return;
    }

    const target = productToDelete;

    if (isPreviewMode) {
      if (target.gambar_url && createdObjectUrlsRef.current.has(target.gambar_url)) {
        URL.revokeObjectURL(target.gambar_url);
        createdObjectUrlsRef.current.delete(target.gambar_url);
      }

      setDeletedPreviewIds((prev) => (prev.includes(target.id) ? prev : [...prev, target.id]));
      setProductToDelete(null);

      if (selectedProductId === target.id) {
        setSelectedProductId(null);
        setViewMode('list');
      }

      setToast({
        type: 'success',
        title: 'Berhasil',
        message: 'Produk dihapus dari daftar.',
      });
      return;
    }

    setIsDeleting(true);
    setDeleteErrorMessage(null);

    try {
      await deleteProduct(target.id);
    } catch (error) {
      const apiError = normalizeApiError(error);
      setDeleteErrorMessage(apiError.message);
      setIsDeleting(false);
      return;
    }

    setIsDeleting(false);
    setDeleteErrorMessage(null);
    setProductToDelete(null);

    if (selectedProductId === target.id) {
      setSelectedProductId(null);
      setViewMode('list');
    }

    await revalidateProductCachesSafely('Berhasil', `Produk "${target.nama}" berhasil dihapus.`);
  };

  const handleNavSelect = (key: NavigationKey) => {
    if (onNavSelect) {
      onNavSelect(key);
      return;
    }
    if (key === 'products') {
      setViewMode('list');
      setSelectedProductId(null);
      setNavNotice(null);
      return;
    }

    const selectedItem = NAVIGATION_ITEMS.find((item) => item.key === key);
    if (selectedItem) {
      setNavNotice(`Menu "${selectedItem.label}" belum dihubungkan pada pratinjau Produk.`);
    }
  };

  const categoryFilterOptions = categories.map((cat) => ({
    value: cat.id,
    label: cat.name,
  }));

  const renderToast = () => {
    if (!toast) {
      return null;
    }

    const isSuccess = toast.type === 'success';

    return (
      <div
        role="status"
        aria-live="polite"
        className={`flex items-start justify-between gap-4 rounded-control border px-4 py-3 text-body ${
          isSuccess
            ? 'border-stock-normal/40 bg-stock-normal/10 text-stock-normal'
            : 'border-stock-out/40 bg-stock-out/10 text-stock-out'
        }`}
      >
        <div>
          <span className="font-semibold">{toast.title}: </span>
          <span>{toast.message}</span>
        </div>
        <button
          type="button"
          onClick={() => setToast(null)}
          aria-label="Tutup notifikasi"
          className="text-caption font-semibold underline cursor-pointer"
        >
          Tutup
        </button>
      </div>
    );
  };

  const renderContent = () => {
    if (viewMode === 'detail') {
      if (!isPreviewMode && isDetailLoading && !selectedProduct) {
        return (
          <div
            role="status"
            aria-live="polite"
            className="rounded-dialog border border-border bg-surface p-8 text-center"
          >
            <p className="text-body font-semibold text-text-primary">Memuat detail produk…</p>
          </div>
        );
      }

      if (!isPreviewMode && detailError && !selectedProduct) {
        return (
          <div role="alert" className="rounded-dialog border border-stock-out/40 bg-surface p-8 text-center">
            <h2 className="text-heading-3 text-text-primary">Detail produk gagal dimuat</h2>
            <p className="mt-1 text-body text-text-secondary">{normalizeApiError(detailError).message}</p>
            <div className="mt-5 flex flex-wrap justify-center gap-3">
              <Button variant="secondary" onClick={() => void mutateDetail()}>
                Coba lagi
              </Button>
              <Button
                variant="secondary"
                onClick={() => {
                  setViewMode('list');
                  setSelectedProductId(null);
                }}
              >
                Kembali ke daftar
              </Button>
            </div>
          </div>
        );
      }

      if (selectedProduct) {
        return (
          <ProductDetailView
            product={selectedProduct}
            isOwner={isOwner}
            isPreviewMode={isPreviewMode}
            onBack={() => {
              setViewMode('list');
              setSelectedProductId(null);
            }}
            onEdit={handleOpenEdit}
            onDelete={handleOpenDeleteModal}
          />
        );
      }
    }

    if (viewMode === 'add' && isOwner) {
      return (
        <ProductFormView
          key="add-product-form"
          mode="add"
          categories={categories}
          isSubmitting={isSubmitting}
          serverError={formServerError}
          onClearServerError={() => setFormServerError(null)}
          isPreviewMode={isPreviewMode}
          onCancel={() => {
            setFormServerError(null);
            setViewMode('list');
          }}
          onSubmit={handleFormSubmit}
        />
      );
    }

    if (viewMode === 'edit' && isOwner && selectedProduct) {
      return (
        <ProductFormView
          key={`edit-product-form-${selectedProduct.id}`}
          mode="edit"
          categories={categories}
          initialProduct={selectedProduct}
          isSubmitting={isSubmitting}
          serverError={formServerError}
          onClearServerError={() => setFormServerError(null)}
          isPreviewMode={isPreviewMode}
          onCancel={() => {
            setFormServerError(null);
            setViewMode('detail');
          }}
          onSubmit={handleFormSubmit}
        />
      );
    }

    const listErrorMessage = listError
      ? normalizeApiError(listError).message
      : 'Terjadi kendala saat menampilkan data produk. Silakan coba lagi.';

    return (
      <div className="space-y-6">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-heading-1 text-text-primary">Produk</h1>
              {isPreviewMode && (
                <span className="inline-flex items-center rounded-control border border-accent/40 bg-accent/15 px-2.5 py-0.5 text-caption font-semibold text-text-primary">
                  DATA SIMULASI
                </span>
              )}
            </div>
            <p className="text-body text-text-secondary">
              {isOwner
                ? 'Kelola daftar produk, harga jual, dan batas stok minimum warung.'
                : 'Lihat daftar produk, harga jual, dan ketersediaan stok warung.'}
            </p>
          </div>

          {isOwner && (
            <Button variant="primary" onClick={handleOpenAdd} className="w-full md:w-auto">
              <span className="inline-flex items-center gap-2">
                <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Tambah Produk</span>
              </span>
            </Button>
          )}
        </div>

        <section
          aria-label="Pencarian dan filter produk"
          className="rounded-dialog border border-border bg-surface p-4 md:p-5"
        >
          <div className="grid grid-cols-1 gap-4 md:grid-cols-12 md:items-end">
            <form onSubmit={handleSearchSubmit} className="flex flex-col gap-2 sm:flex-row sm:items-end md:col-span-7">
              <TextField
                name="searchProduct"
                label="Cari produk"
                type="search"
                value={searchInput}
                onChange={(event) => {
                  const nextValue = event.target.value;
                  setSearchInput(nextValue);
                  if (isPreviewMode) {
                    setAppliedSearchQuery(nextValue);
                  }
                }}
                placeholder="Cari nama produk..."
                className="flex-1"
              />
              <Button type="submit" variant="secondary" className="w-full sm:w-auto">
                <span className="inline-flex items-center gap-2">
                  <Search className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Cari</span>
                </span>
              </Button>
            </form>

            <div className="md:col-span-5">
              <SelectField
                name="categoryFilter"
                label="Kategori"
                value={selectedCategoryId}
                onChange={(event) => handleCategoryFilterChange(event.target.value)}
                options={categoryFilterOptions}
                placeholder="Semua kategori"
              />
            </div>
          </div>

          <div role="group" aria-label="Filter status stok" className="mt-4 flex flex-wrap gap-2">
            {STATUS_FILTER_OPTIONS.map((option) => {
              const isSelected = selectedStatusFilter === option.value;

              return (
                <button
                  key={option.value}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => handleStatusFilterChange(option.value)}
                  className={`inline-flex h-9 items-center rounded-control border px-3.5 text-label transition-colors cursor-pointer ${
                    isSelected
                      ? 'border-primary bg-primary text-surface'
                      : 'border-border bg-surface text-text-primary hover:bg-background'
                  }`}
                >
                  {option.label}
                </button>
              );
            })}
          </div>
        </section>

        {effectiveListState === 'loading' ? (
          <div
            role="status"
            aria-live="polite"
            className="rounded-dialog border border-border bg-surface p-8 text-center"
          >
            <p className="text-body font-semibold text-text-primary">Memuat produk…</p>
            <p className="mt-1 text-caption text-text-secondary">
              {isPreviewMode ? 'Menyiapkan data simulasi produk warung.' : 'Mengambil data produk dari server.'}
            </p>
          </div>
        ) : effectiveListState === 'error' ? (
          <div role="alert" className="rounded-dialog border border-stock-out/40 bg-surface p-8 text-center">
            <h2 className="text-heading-3 text-text-primary">Daftar produk gagal dimuat</h2>
            <p className="mt-1 text-body text-text-secondary">{listErrorMessage}</p>
            <div className="mt-5 flex justify-center">
              <Button variant="secondary" onClick={handleRetryLoad}>
                Coba lagi
              </Button>
            </div>
          </div>
        ) : displayedProducts.length === 0 && hasActiveFilter ? (
          <div className="rounded-dialog border border-border bg-surface p-8 text-center">
            <h2 className="text-heading-3 text-text-primary">Produk tidak ditemukan</h2>
            <p className="mt-1 text-body text-text-secondary">
              Tidak ada produk yang sesuai dengan kata kunci atau filter yang dipilih.
            </p>
            <div className="mt-5 flex justify-center">
              <Button variant="secondary" onClick={handleResetFilters}>
                Atur ulang filter
              </Button>
            </div>
          </div>
        ) : displayedProducts.length === 0 ? (
          <div className="rounded-dialog border border-border bg-surface p-8 text-center">
            <h2 className="text-heading-3 text-text-primary">Belum ada produk</h2>
            <p className="mt-1 text-body text-text-secondary">
              {isOwner
                ? 'Tambahkan produk pertama untuk mulai memantau harga dan stok.'
                : 'Belum ada data produk yang tersedia saat ini.'}
            </p>
            {isOwner && (
              <div className="mt-5 flex justify-center">
                <Button variant="primary" onClick={handleOpenAdd}>
                  <span className="inline-flex items-center gap-2">
                    <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>Tambah produk</span>
                  </span>
                </Button>
              </div>
            )}
          </div>
        ) : (
          <>
            <div className="hidden overflow-x-auto rounded-dialog border border-border bg-surface md:block">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="border-b border-border bg-background/60 text-caption font-semibold text-text-secondary">
                    <th scope="col" className="w-12 px-4 py-3">No.</th>
                    <th className="px-4 py-3">Produk</th>
                    <th className="px-4 py-3">Kategori</th>
                    <th className="px-4 py-3">Satuan</th>
                    <th className="px-4 py-3">Harga jual</th>
                    <th className="px-4 py-3">Stok</th>
                    <th className="px-4 py-3">Minimum</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border text-body text-text-primary">
                  {displayedProducts.map((product, index) => {
                    const rowNumber = (paginationMeta ? (paginationMeta.page - 1) * paginationMeta.limit : 0) + index + 1;
                    const isTracked = product.jenis_persediaan === 'fisik';
                    const badge = getStockBadgeInfo(product);

                    return (
                      <tr key={product.id} className="h-table-row transition-colors hover:bg-background/40">
                        <td className="w-12 px-4 py-3 text-text-muted tabular-nums">{rowNumber}</td>
                        <td className="px-4 py-3 font-semibold text-text-primary">{product.nama}</td>
                        <td className="px-4 py-3 text-text-secondary">{product.kategori.nama}</td>
                        <td className="px-4 py-3 text-text-secondary">{product.satuan}</td>
                        <td className="px-4 py-3 font-medium">{formatRupiah(product.harga_jual)}</td>
                        <td className="px-4 py-3">{isTracked ? formatStockQuantity(product.jumlah_stok) : '—'}</td>
                        <td className="px-4 py-3">{isTracked ? formatStockQuantity(product.stok_minimum) : '—'}</td>
                        <td className="px-4 py-3">
                          <span
                            className={`inline-flex items-center rounded-control border px-2.5 py-0.5 text-caption font-semibold ${badge.className}`}
                          >
                            {badge.label}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center justify-end gap-3">
                            <button
                              type="button"
                              onClick={() => handleOpenDetail(product)}
                              className="text-label font-semibold text-primary hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary cursor-pointer"
                            >
                              <span className="inline-flex items-center gap-1.5">
                                <Eye className="h-4 w-4 shrink-0" aria-hidden="true" />
                                <span>Detail</span>
                              </span>
                            </button>
                            {isOwner && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => handleOpenEdit(product)}
                                  className="text-label font-semibold text-text-primary hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary cursor-pointer"
                                >
                                  <span className="inline-flex items-center gap-1.5">
                                    <Pencil className="h-4 w-4 shrink-0" aria-hidden="true" />
                                    <span>Edit</span>
                                  </span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleOpenDeleteModal(product)}
                                  className="text-label font-semibold text-stock-out hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stock-out cursor-pointer"
                                >
                                  <span className="inline-flex items-center gap-1.5">
                                    <Trash2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                                    <span>Hapus</span>
                                  </span>
                                </button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="space-y-3 md:hidden">
              {displayedProducts.map((product, index) => {
                const rowNumber = (paginationMeta ? (paginationMeta.page - 1) * paginationMeta.limit : 0) + index + 1;
                const isTracked = product.jenis_persediaan === 'fisik';
                const badge = getStockBadgeInfo(product);

                return (
                  <article key={product.id} className="rounded-dialog border border-border bg-surface p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h2 className="text-body-large font-semibold text-text-primary">
                          <span className="mr-1.5 text-caption font-normal text-text-muted tabular-nums">
                            #{rowNumber}
                          </span>
                          {product.nama}
                        </h2>
                        <p className="text-caption text-text-secondary">
                          {product.kategori.nama} · {product.satuan}
                        </p>
                      </div>
                      <span
                        className={`inline-flex shrink-0 items-center rounded-control border px-2.5 py-0.5 text-caption font-semibold ${badge.className}`}
                      >
                        {badge.label}
                      </span>
                    </div>

                    <dl className="mt-4 grid grid-cols-3 gap-2 border-t border-border pt-3 text-caption">
                      <div>
                        <dt className="text-text-secondary">Harga jual</dt>
                        <dd className="mt-0.5 font-semibold text-text-primary">{formatRupiah(product.harga_jual)}</dd>
                      </div>
                      <div>
                        <dt className="text-text-secondary">Stok</dt>
                        <dd className="mt-0.5 font-semibold text-text-primary">
                          {isTracked ? formatStockQuantity(product.jumlah_stok) : '—'}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-text-secondary">Minimum</dt>
                        <dd className="mt-0.5 font-semibold text-text-primary">
                          {isTracked ? formatStockQuantity(product.stok_minimum) : '—'}
                        </dd>
                      </div>
                    </dl>

                    <div className="mt-4 flex flex-wrap gap-2 border-t border-border pt-3">
                      <Button variant="secondary" onClick={() => handleOpenDetail(product)} className="flex-1">
                        <span className="inline-flex items-center gap-2">
                          <Eye className="h-4 w-4 shrink-0" aria-hidden="true" />
                          <span>Detail</span>
                        </span>
                      </Button>
                      {isOwner && (
                        <>
                          <Button variant="secondary" onClick={() => handleOpenEdit(product)} className="flex-1">
                            <span className="inline-flex items-center gap-2">
                              <Pencil className="h-4 w-4 shrink-0" aria-hidden="true" />
                              <span>Edit</span>
                            </span>
                          </Button>
                          <Button variant="danger" onClick={() => handleOpenDeleteModal(product)} className="flex-1">
                            <span className="inline-flex items-center gap-2">
                              <Trash2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                              <span>Hapus</span>
                            </span>
                          </Button>
                        </>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>

            {paginationMeta && (
              <nav
                aria-label="Navigasi halaman produk"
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
          </>
        )}
      </div>
    );
  };

  const pageTitle =
    viewMode === 'detail'
      ? 'Detail Produk'
      : viewMode === 'add'
        ? 'Tambah Produk'
        : viewMode === 'edit'
          ? 'Edit Produk'
          : 'Produk';

  return (
    <ApplicationLayout
      pageTitle={pageTitle}
      activeNavKey="products"
      userRole={userRole}
      userName={userName}
      onNavSelect={handleNavSelect}
    >
      <div className="space-y-4">
        {navNotice && (
          <div
            role="status"
            className="rounded-control border border-border bg-surface px-4 py-3 text-body text-text-secondary"
          >
            {navNotice}
          </div>
        )}

        {renderToast()}
        {renderContent()}
      </div>

      {isOwner && (
        <ProductDeleteModal
          isOpen={Boolean(productToDelete)}
          product={productToDelete}
          errorMessage={deleteErrorMessage}
          isDeleting={isDeleting}
          onClose={handleCloseDeleteModal}
          onConfirm={handleConfirmDelete}
        />
      )}
    </ApplicationLayout>
  );
}
