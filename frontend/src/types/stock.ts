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
