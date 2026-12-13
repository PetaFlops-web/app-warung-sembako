export type InventoryType = 'fisik' | 'non-fisik';
export type StockStatus = 'NORMAL' | 'LOW' | 'OUT_OF_STOCK';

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
