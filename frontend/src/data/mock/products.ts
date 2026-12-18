import { CATEGORIES_DUMMY_PAYLOAD } from './categories';
import type {
  ProductCategoryRef,
  ProductItem,
} from '../../types/product';
import { STOCK_STATUS_LABELS } from '../../utils/stock';

export interface ProductsSimulationPayload {
  data: readonly ProductItem[];
}

const categoryMap = new Map(CATEGORIES_DUMMY_PAYLOAD.data.map((cat) => [cat.name, { id: cat.id, nama: cat.name }]));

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
      jenis_persediaan: 'fisik',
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
      jenis_persediaan: 'fisik',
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
      jenis_persediaan: 'fisik',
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
      jenis_persediaan: 'fisik',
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
      jenis_persediaan: 'non-fisik',
      gambar_id: null,
      gambar_url: null,
      aktif: true,
      dibuat_pada: '2026-12-01T08:50:00.000Z',
      diperbarui_pada: '2026-12-01T08:50:00.000Z',
    },
  ],
};
