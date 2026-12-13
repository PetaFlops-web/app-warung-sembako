import type { InventoryType, ProductItem, StockStatus } from '../types/product';

export const STOCK_STATUS_LABELS: Record<StockStatus, string> = {
  NORMAL: 'Normal',
  LOW: 'Menipis',
  OUT_OF_STOCK: 'Habis',
};

// Menghitung status stok produk berdasarkan jenis persediaan dan ambang minimum.
export function computeStockStatus(stock: number, minStock: number, inventoryType: InventoryType): StockStatus | null {
  if (inventoryType === 'non-fisik') {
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
  if (product.jenis_persediaan === 'non-fisik' || product.status_stok === null) {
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
