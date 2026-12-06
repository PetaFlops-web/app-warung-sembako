// Key navigasi utama yang digunakan pada sidebar desktop dan drawer mobile.
export type NavigationKey =
  | 'dashboard'
  | 'categories'
  | 'products'
  | 'stock-movements'
  | 'restock-list';

// Struktur item navigasi utama aplikasi.
export interface NavigationItem {
  key: NavigationKey;
  label: string;
}

// Peran pengguna yang didukung oleh tampilan shell aplikasi.
export type UserRole = 'OWNER' | 'KEEPER';

// Daftar lima menu navigasi utama sesuai desain Figma terbaru yang disetujui.
export const NAVIGATION_ITEMS: readonly NavigationItem[] = [
  { key: 'dashboard', label: 'Dashboard' },
  { key: 'categories', label: 'Kategori' },
  { key: 'products', label: 'Produk' },
  { key: 'stock-movements', label: 'Pergerakan Stok' },
  { key: 'restock-list', label: 'Daftar Restock' },
] as const;
