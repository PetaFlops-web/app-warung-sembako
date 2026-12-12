import {
  computeStockStatus,
  formatStockQuantity,
  PRODUCTS_DUMMY_PAYLOAD,
  type ProductCategoryRef,
} from '../products/productDummyData';

export type RestockStatusCode = 'OUT_OF_STOCK' | 'LOW';

export interface RestockListItem {
  id_produk: string;
  nama: string;
  kategori: ProductCategoryRef;
  satuan: string;
  jumlah_stok: number;
  stok_minimum: number;
  selisih_ke_stok_minimum: number;
  status_stok: 'HABIS' | 'MENIPIS';
  status_stok_kode: RestockStatusCode;
}

// Menurunkan daftar restock simulasi secara immutable dari PRODUCTS_DUMMY_PAYLOAD.
// Hanya produk fisik yang berstatus OUT_OF_STOCK (Habis) atau LOW (Menipis) yang disertakan.
export function getRestockDummyItems(): RestockListItem[] {
  const items: RestockListItem[] = [];

  for (const product of PRODUCTS_DUMMY_PAYLOAD.data) {
    if (!product.aktif || product.jenis_persediaan !== 'fisik') {
      continue;
    }

    const status = computeStockStatus(product.jumlah_stok, product.stok_minimum, product.jenis_persediaan);
    if (status !== 'OUT_OF_STOCK' && status !== 'LOW') {
      continue;
    }

    items.push({
      id_produk: product.id,
      nama: product.nama,
      kategori: { ...product.kategori },
      satuan: product.satuan,
      jumlah_stok: product.jumlah_stok,
      stok_minimum: product.stok_minimum,
      selisih_ke_stok_minimum: product.jumlah_stok - product.stok_minimum,
      status_stok: status === 'OUT_OF_STOCK' ? 'HABIS' : 'MENIPIS',
      status_stok_kode: status,
    });
  }

  // Urutan wajib: Habis (OUT_OF_STOCK) di atas Menipis (LOW), mempertahankan urutan relatif sumber.
  return items.sort((a, b) => {
    if (a.status_stok_kode === b.status_stok_kode) return 0;
    return a.status_stok_kode === 'OUT_OF_STOCK' ? -1 : 1;
  });
}

// Memformat selisih ke stok minimum menjadi teks yang mudah dipahami tanpa menyebutnya rekomendasi pembelian.
export function formatRestockDeficit(diff: number, unit: string): string {
  const absDiff = Math.abs(diff);
  if (absDiff === 0) {
    return `Tepat di batas minimum (${formatStockQuantity(0)} ${unit})`;
  }
  return `Kurang ${formatStockQuantity(absDiff)} ${unit}`;
}
