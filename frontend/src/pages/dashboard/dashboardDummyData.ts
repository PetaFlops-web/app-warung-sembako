// Status stok yang membutuhkan perhatian pada daftar restock.
export type RestockStatus = 'OUT_OF_STOCK' | 'LOW';

// Ringkasan kondisi stok warung untuk tiga metrik utama dashboard.
export interface DashboardStockSummary {
  totalProducts: number;
  lowStockCount: number;
  outOfStockCount: number;
}

// Item produk simulasi pada preview daftar restock.
export interface RestockPreviewItem {
  id: string;
  code: string;
  name: string;
  stock: number;
  minStock: number;
  unit: string;
  status: RestockStatus;
}

// Aktivitas pergerakan stok masuk atau keluar pada preview dashboard.
export interface RecentStockMovement {
  id: string;
  productName: string;
  type: 'IN' | 'OUT';
  timeLabel: string;
  note: string;
  quantity: number;
  unit: string;
}

// Kumpulan data simulasi lokal untuk kebutuhan tampilan awal dashboard.
export interface DashboardDummyData {
  summary: DashboardStockSummary;
  totalAttentionCount: number;
  restockPreview: readonly RestockPreviewItem[];
  activityDateLabel: string;
  recentMovements: readonly RecentStockMovement[];
}

// Data simulasi lokal sesuai konteks Warung Sembako Mbak Hesti (bukan data aktual UMKM).
export const DASHBOARD_DUMMY_DATA: DashboardDummyData = {
  summary: {
    totalProducts: 128,
    lowStockCount: 6,
    outOfStockCount: 2,
  },
  totalAttentionCount: 8,
  restockPreview: [
    {
      id: 'sim-001',
      code: 'SIM-001',
      name: 'Gula pasir 1 kg',
      stock: 0,
      minStock: 12,
      unit: 'bungkus',
      status: 'OUT_OF_STOCK',
    },
    {
      id: 'sim-002',
      code: 'SIM-002',
      name: 'Minyak goreng 1 L',
      stock: 0,
      minStock: 10,
      unit: 'botol',
      status: 'OUT_OF_STOCK',
    },
    {
      id: 'sim-003',
      code: 'SIM-003',
      name: 'Beras medium 5 kg',
      stock: 4,
      minStock: 8,
      unit: 'karung',
      status: 'LOW',
    },
  ],
  activityDateLabel: '02 Des 2026',
  recentMovements: [
    {
      id: 'mov-001',
      productName: 'Beras medium 5 kg',
      type: 'OUT',
      timeLabel: '10.15',
      note: 'Pengeluaran barang',
      quantity: 4,
      unit: 'karung',
    },
    {
      id: 'mov-002',
      productName: 'Beras medium 5 kg',
      type: 'IN',
      timeLabel: '09.40',
      note: 'Penerimaan pemasok',
      quantity: 8,
      unit: 'karung',
    },
  ],
};
