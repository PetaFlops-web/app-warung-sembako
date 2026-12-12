import { PRODUCTS_DUMMY_PAYLOAD, type ProductItem, type StockStatus } from '../products/productDummyData';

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
    peran: 'OWNER' | 'KEEPER';
  };
  dibuat_pada: string;
}

export const MOVEMENT_TYPE_LABELS: Record<StockMovementType, string> = {
  INITIAL: 'Stok Awal',
  IN: 'Masuk',
  OUT: 'Keluar',
  ADJUSTMENT: 'Penyesuaian',
};

export const MOVEMENT_CONTRACT_MAP: Record<StockMovementType, StockMovementRecord['jenis_pergerakan']> = {
  INITIAL: 'AWAL',
  IN: 'MASUK',
  OUT: 'KELUAR',
  ADJUSTMENT: 'PENYESUAIAN',
};

// Mengambil salinan produk fisik dari PRODUCTS_DUMMY_PAYLOAD tanpa memutasi sumber asli.
export function getInitialFisikProducts(): ProductItem[] {
  return PRODUCTS_DUMMY_PAYLOAD.data
    .filter((product) => product.jenis_persediaan === 'fisik')
    .map((product) => ({ ...product, kategori: { ...product.kategori } }));
}

export const STOCK_MOVEMENTS_DUMMY_DATA: readonly StockMovementRecord[] = [
  {
    id: 'sim-mov-001',
    produk: { id: 'sim-prod-001', nama: 'Beras Ramos 5kg', satuan: 'karung' },
    jenis_pergerakan: 'MASUK',
    tipe: 'IN',
    jumlah: 10,
    jumlah_sebelum: 4,
    jumlah_sesudah: 14,
    status_stok_setelah: 'NORMAL',
    catatan: 'Kulakan pagi dari agen beras',
    dibuat_oleh: { id: 1, nama_pengguna: 'Mbak Hesti', peran: 'OWNER' },
    dibuat_pada: '2026-12-12T07:30:00.000Z',
  },
  {
    id: 'sim-mov-002',
    produk: { id: 'sim-prod-002', nama: 'Minyak Goreng 1L', satuan: 'botol' },
    jenis_pergerakan: 'KELUAR',
    tipe: 'OUT',
    jumlah: 3,
    jumlah_sebelum: 6,
    jumlah_sesudah: 3,
    status_stok_setelah: 'LOW',
    catatan: 'Penjualan harian etalase',
    dibuat_oleh: { id: 2, nama_pengguna: 'Mbak Sari', peran: 'KEEPER' },
    dibuat_pada: '2026-12-12T09:15:00.000Z',
  },
  {
    id: 'sim-mov-003',
    produk: { id: 'sim-prod-003', nama: 'Gula Pasir 1kg', satuan: 'kg' },
    jenis_pergerakan: 'PENYESUAIAN',
    tipe: 'ADJUSTMENT',
    jumlah: 1.5,
    jumlah_sebelum: 3.5,
    jumlah_sesudah: 2,
    status_stok_setelah: 'LOW',
    catatan: 'Penyesuaian stok opname rak depan',
    dibuat_oleh: { id: 1, nama_pengguna: 'Mbak Hesti', peran: 'OWNER' },
    dibuat_pada: '2026-12-11T16:40:00.000Z',
  },
  {
    id: 'sim-mov-004',
    produk: { id: 'sim-prod-004', nama: 'Telur Ayam Negeri', satuan: 'kg' },
    jenis_pergerakan: 'KELUAR',
    tipe: 'OUT',
    jumlah: 4,
    jumlah_sebelum: 4,
    jumlah_sesudah: 0,
    status_stok_setelah: 'OUT_OF_STOCK',
    catatan: 'Stok etalase habis terjual',
    dibuat_oleh: { id: 2, nama_pengguna: 'Mbak Sari', peran: 'KEEPER' },
    dibuat_pada: '2026-12-11T14:10:00.000Z',
  },
];
