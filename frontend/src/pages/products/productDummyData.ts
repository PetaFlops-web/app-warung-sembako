import { CATEGORIES_DUMMY_PAYLOAD } from '../categories/categoriesDummyData';

export type InventoryType = 'TRACKED' | 'NOT_TRACKED';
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

export interface ProductsSimulationPayload {
  data: readonly ProductItem[];
}

export const STOCK_STATUS_LABELS: Record<StockStatus, string> = {
  NORMAL: 'Normal',
  LOW: 'Menipis',
  OUT_OF_STOCK: 'Habis',
};

// Menghitung status stok produk berdasarkan jenis persediaan dan ambang minimum.
export function computeStockStatus(
  stock: number,
  minStock: number,
  inventoryType: InventoryType,
): StockStatus | null {
  if (inventoryType === 'NOT_TRACKED') {
    return null;
  }

  if (stock <= 0) {
    return 'OUT_OF_STOCK';
  }

  if (stock <= minStock) {
    return 'LOW';
  }

  return 'NORMAL';
}

// Menentukan label dan kelas badge Midnight Petrol untuk status stok atau produk tidak dipantau.
export function getStockBadgeInfo(product: Pick<ProductItem, 'jenis_persediaan' | 'status_stok'>): {
  label: string;
  className: string;
} {
  if (product.jenis_persediaan === 'NOT_TRACKED' || product.status_stok === null) {
    return {
      label: 'Tidak Dipantau',
      className: 'bg-stock-untracked/12 text-stock-untracked border-stock-untracked/30',
    };
  }

  switch (product.status_stok) {
    case 'NORMAL':
      return {
        label: STOCK_STATUS_LABELS.NORMAL,
        className: 'bg-stock-normal/12 text-stock-normal border-stock-normal/30',
      };
    case 'LOW':
      return {
        label: STOCK_STATUS_LABELS.LOW,
        className: 'bg-stock-low/12 text-stock-low border-stock-low/30',
      };
    case 'OUT_OF_STOCK':
      return {
        label: STOCK_STATUS_LABELS.OUT_OF_STOCK,
        className: 'bg-stock-out/12 text-stock-out border-stock-out/30',
      };
  }
}

export function formatRupiah(amount: number): string {
  return `Rp${new Intl.NumberFormat('id-ID').format(amount)}`;
}

export function formatStockQuantity(value: number): string {
  return new Intl.NumberFormat('id-ID', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 3,
  }).format(value);
}

// Memastikan angka tidak memiliki lebih dari 3 angka desimal sesuai kontrak backend.
export function hasAtMostThreeDecimals(value: number): boolean {
  return Number.isFinite(value) && Math.abs(value * 1000 - Math.round(value * 1000)) < 1e-6;
}

const categoryMap = new Map(
  CATEGORIES_DUMMY_PAYLOAD.data.map((cat) => [cat.name, { id: cat.id, nama: cat.name }]),
);

function getCategoryRef(name: string): ProductCategoryRef {
  return categoryMap.get(name) ?? { id: 'sim-cat-unknown', nama: name };
}

// Data simulasi lokal produk Warung Sembako Mbak Hesti (bukan data aktual warung).
export const PRODUCTS_DUMMY_PAYLOAD: ProductsSimulationPayload = {
  data: [
    {
      id: 'sim-prod-001',
      nama: 'Beras medium 5 kg',
      kategori: getCategoryRef('Bahan pokok'),
      satuan: 'karung',
      harga_jual: 68000,
      jumlah_stok: 4,
      stok_minimum: 8,
      status_stok: 'LOW',
      status_stok_label: STOCK_STATUS_LABELS.LOW,
      jenis_persediaan: 'TRACKED',
      gambar_id: null,
      gambar_url: null,
      aktif: true,
      dibuat_pada: '2026-12-01T08:30:00.000Z',
      diperbarui_pada: '2026-12-01T08:30:00.000Z',
    },
    {
      id: 'sim-prod-002',
      nama: 'Gula pasir 1 kg',
      kategori: getCategoryRef('Bahan pokok'),
      satuan: 'bungkus',
      harga_jual: 18000,
      jumlah_stok: 0,
      stok_minimum: 12,
      status_stok: 'OUT_OF_STOCK',
      status_stok_label: STOCK_STATUS_LABELS.OUT_OF_STOCK,
      jenis_persediaan: 'TRACKED',
      gambar_id: null,
      gambar_url: null,
      aktif: true,
      dibuat_pada: '2026-12-01T08:35:00.000Z',
      diperbarui_pada: '2026-12-01T08:35:00.000Z',
    },
    {
      id: 'sim-prod-003',
      nama: 'Minyak goreng 1 L',
      kategori: getCategoryRef('Bahan pokok'),
      satuan: 'botol',
      harga_jual: 19000,
      jumlah_stok: 0,
      stok_minimum: 10,
      status_stok: 'OUT_OF_STOCK',
      status_stok_label: STOCK_STATUS_LABELS.OUT_OF_STOCK,
      jenis_persediaan: 'TRACKED',
      gambar_id: null,
      gambar_url: null,
      aktif: true,
      dibuat_pada: '2026-12-01T08:40:00.000Z',
      diperbarui_pada: '2026-12-01T08:40:00.000Z',
    },
    {
      id: 'sim-prod-004',
      nama: 'Telur ayam',
      kategori: getCategoryRef('Bahan segar'),
      satuan: 'kg',
      harga_jual: 29000,
      jumlah_stok: 18,
      stok_minimum: 5,
      status_stok: 'NORMAL',
      status_stok_label: STOCK_STATUS_LABELS.NORMAL,
      jenis_persediaan: 'TRACKED',
      gambar_id: null,
      gambar_url: null,
      aktif: true,
      dibuat_pada: '2026-12-01T08:45:00.000Z',
      diperbarui_pada: '2026-12-01T08:45:00.000Z',
    },
    {
      id: 'sim-prod-005',
      nama: 'Pulsa reguler 10.000',
      kategori: getCategoryRef('Produk digital'),
      satuan: 'transaksi',
      harga_jual: 12000,
      jumlah_stok: 0,
      stok_minimum: 0,
      status_stok: null,
      status_stok_label: null,
      jenis_persediaan: 'NOT_TRACKED',
      gambar_id: null,
      gambar_url: null,
      aktif: true,
      dibuat_pada: '2026-12-01T08:50:00.000Z',
      diperbarui_pada: '2026-12-01T08:50:00.000Z',
    },
  ],
};
