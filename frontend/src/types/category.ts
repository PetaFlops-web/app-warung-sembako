// Item kategori produk pada domain frontend.
export interface CategoryItem {
  id: string;
  name: string;
  createdAt: string;
  updatedAt?: string;
}

// Metadata pagination daftar kategori dari backend.
export interface CategoryListMeta {
  page: number;
  limit: number;
  totalData: number;
  totalPages: number;
}

// Hasil pengambilan daftar kategori beserta metadata pagination.
export interface CategoryListResult {
  items: CategoryItem[];
  meta: CategoryListMeta;
}

// Parameter query untuk mengambil daftar kategori.
export interface GetCategoriesParams {
  halaman?: number;
  limit?: number;
}
