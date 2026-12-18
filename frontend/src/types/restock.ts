import type { ProductCategoryRef } from './product';

export type RestockStatusCode = 'OUT_OF_STOCK' | 'LOW';

export interface RestockListItem {
  id_produk: string;
  nama: string;
  kategori: ProductCategoryRef;
  satuan: string;
  pemasok?: string | null;
  harga_beli?: number;
  jumlah_stok: number;
  stok_minimum: number;
  selisih_ke_stok_minimum: number;
  status_stok: 'HABIS' | 'MENIPIS';
  status_stok_kode: RestockStatusCode;
}

// Parameter query untuk mengambil daftar restock dari GET /api/restock-list.
export interface GetRestockListParams {
  id_kategori?: string;
  status_stok?: RestockStatusCode;
  halaman?: number;
  limit?: number;
}

// Metadata pagination daftar restock dari backend.
export interface RestockListMeta {
  page: number;
  limit: number;
  totalData: number;
  totalPages: number;
}

// Hasil pengambilan daftar restock beserta metadata pagination.
export interface RestockListResult {
  items: RestockListItem[];
  meta: RestockListMeta;
}
