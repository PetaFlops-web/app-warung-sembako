import type { ProductCategoryRef } from './product';

export type RestockStatusCode = 'OUT_OF_STOCK' | 'LOW';

export interface RestockListItem {
  id_produk: string;
  nama: string;
  kategori: ProductCategoryRef;
  satuan: string;
  jumlah_stok: number;
  stok_minimum: number;
  selisih_ke_stok_minimum: number;
  status_stok: 'HABIS' | 'MENIPIS';
  status_stok_kode: RestockStatusCode;
}
