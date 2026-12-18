export type InventoryType = 'fisik' | 'non-fisik';
export type StockStatus = 'NORMAL' | 'LOW' | 'OUT_OF_STOCK';
export type ProductSortOption =
  | 'nama'
  | '-nama'
  | 'jumlah_stok'
  | '-jumlah_stok'
  | 'harga_jual'
  | '-harga_jual'
  | 'diperbarui_pada'
  | '-diperbarui_pada';

export interface ProductCategoryRef {
  id: string;
  nama: string;
}

// Struktur item produk yang selaras dengan response product-mapper.ts di backend.
export interface ProductItem {
  id: string;
  nama: string;
  kategori: ProductCategoryRef;
  satuan: string;
  pemasok?: string | null;
  harga_beli?: number;
  harga_jual: number;
  jumlah_stok: number;
  stok_minimum: number;
  status_stok: StockStatus | null;
  status_stok_label: string | null;
  jenis_persediaan: InventoryType;
  gambar_id: string | null;
  gambar_url: string | null;
  aktif: boolean;
  dibuat_pada: string;
  diperbarui_pada: string;
}

// Parameter query untuk mengambil daftar produk dari GET /api/products.
export interface GetProductsParams {
  q?: string;
  id_kategori?: string;
  status_stok?: StockStatus;
  aktif?: 'true' | 'false' | 'all';
  sort?: ProductSortOption;
  halaman?: number;
  limit?: number;
}

// Metadata pagination daftar produk dari backend.
export interface ProductListMeta {
  page: number;
  limit: number;
  totalData: number;
  totalPages: number;
}

// Hasil daftar produk beserta metadata pagination untuk UI.
export interface ProductListResult {
  items: ProductItem[];
  meta: ProductListMeta;
}

// Payload pembuatan produk baru yang dikirim ke POST /api/products (multipart/form-data).
export interface CreateProductInput {
  nama: string;
  id_kategori: string;
  satuan: string;
  pemasok?: string | null;
  harga_beli: number;
  harga_jual: number;
  stok_minimum: number;
  jenis_persediaan: InventoryType;
  jumlah_stok_awal?: number;
  gambarFile?: File | null;
}

// Payload pembaruan produk untuk PATCH /api/products/:id (JSON, tanpa jumlah_stok dan gambar).
export interface UpdateProductInput {
  nama?: string;
  id_kategori?: string;
  satuan?: string;
  pemasok?: string | null;
  harga_beli?: number;
  harga_jual?: number;
  stok_minimum?: number;
  jenis_persediaan?: InventoryType;
  aktif?: boolean;
}
