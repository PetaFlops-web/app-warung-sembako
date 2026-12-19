// Key navigasi utama yang digunakan pada sidebar desktop dan drawer mobile.
export type NavigationKey =
  | 'dashboard'
  | 'categories'
  | 'products'
  | 'stock-movements'
  | 'restock-list'
  | 'stock-risk'
  | 'ai-assistant'
  | 'keepers';

// Struktur item navigasi utama aplikasi.
export interface NavigationItem {
  key: NavigationKey;
  label: string;
  ownerOnly?: boolean;
}

// Daftar menu navigasi utama aplikasi.
export const NAVIGATION_ITEMS: readonly NavigationItem[] = [
  { key: 'dashboard', label: 'Dashboard' },
  { key: 'categories', label: 'Kategori' },
  { key: 'products', label: 'Produk' },
  { key: 'stock-movements', label: 'Pergerakan Stok' },
  { key: 'restock-list', label: 'Daftar Restock' },
  { key: 'stock-risk', label: 'Analisis Risiko' },
  { key: 'ai-assistant', label: 'Asisten AI' },
  { key: 'keepers', label: 'Penjaga', ownerOnly: true },
] as const;
