export type StockStatus = 'NORMAL' | 'LOW' | 'OUT_OF_STOCK' | null;

export type InventoryType = 'FISIK' | 'NON_FISIK';
export type JenisPersediaan = 'fisik' | 'non-fisik';
export type MlInventoryType = 'fisik' | 'non_fisik';

export const STOCK_STATUS_LABEL: Record<Exclude<StockStatus, null>, string> = {
  NORMAL: 'Normal',
  LOW: 'Menipis',
  OUT_OF_STOCK: 'Habis',
};

export function toApiInventoryType(inventoryType: InventoryType): JenisPersediaan {
  return inventoryType === 'NON_FISIK' ? 'non-fisik' : 'fisik';
}

export function toMlInventoryType(inventoryType: InventoryType): MlInventoryType {
  return inventoryType === 'NON_FISIK' ? 'non_fisik' : 'fisik';
}

export function toPrismaInventoryType(jenisPersediaan: JenisPersediaan): InventoryType {
  return jenisPersediaan === 'non-fisik' ? 'NON_FISIK' : 'FISIK';
}

export function getStockStatus(
  stock: number,
  minStock: number,
  inventoryType: InventoryType | JenisPersediaan = 'FISIK',
): StockStatus {
  if (inventoryType === 'NON_FISIK' || inventoryType === 'non-fisik') {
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
