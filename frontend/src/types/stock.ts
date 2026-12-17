import type { UserRole } from './auth';
import type { StockStatus } from './product';

export type StockMovementType = 'INITIAL' | 'IN' | 'OUT' | 'ADJUSTMENT';

export interface StockMovementRecord {
  id: string;
  produk: {
    id: string;
    nama: string;
    satuan: string;
  };
  jenis_pergerakan: 'AWAL' | 'MASUK' | 'KELUAR' | 'PENYESUAIAN';
  tipe: StockMovementType;
  jumlah: number;
  jumlah_sebelum: number;
  jumlah_sesudah: number;
  status_stok_setelah: StockStatus | null;
  catatan: string | null;
  dibuat_oleh: {
    id: number;
    nama_pengguna: string;
    peran: UserRole;
  };
  dibuat_pada: string;
}

// Parameter query untuk mengambil riwayat pergerakan stok dari GET /api/stock-movements.
export interface GetStockMovementsParams {
  id_produk?: string;
  jenis_pergerakan?: StockMovementType;
  dibuat_oleh?: number;
  from?: string;
  to?: string;
  halaman?: number;
  limit?: number;
}

// Metadata pagination riwayat pergerakan stok dari backend.
export interface StockMovementListMeta {
  page: number;
  limit: number;
  totalData: number;
  totalPages: number;
}

// Hasil pengambilan riwayat pergerakan stok beserta metadata pagination.
export interface StockMovementListResult {
  items: StockMovementRecord[];
  meta: StockMovementListMeta;
}

// Payload pencatatan barang masuk/keluar untuk POST /api/stock-movements.
export interface CreateStockMovementInput {
  id_produk: string;
  jenis_pergerakan: 'IN' | 'OUT';
  jumlah: number;
  catatan?: string;
}

// Payload penyesuaian stok akhir untuk POST /api/stock-adjustments (khusus OWNER).
export interface CreateStockAdjustmentInput {
  id_produk: string;
  jumlah_baru: number;
  alasan: string;
}

// Ringkasan kondisi stok warung dari GET /api/stock/summary.
export interface StockSummary {
  total_produk: number;
  jumlah_normal: number;
  jumlah_stok_rendah: number;
  jumlah_stok_habis: number;
  waktu_dibuat: string;
}
