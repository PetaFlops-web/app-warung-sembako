// Item kategori produk yang selaras dengan kontrak data backend.
export interface CategoryItem {
  id: string;
  name: string;
  createdAt: string;
}

// Bentuk struktur respons awal GET /api/categories untuk memudahkan adaptasi integrasi.
export interface CategoriesSimulationPayload {
  data: readonly CategoryItem[];
}

// Data simulasi lokal kategori produk Warung Sembako Mbak Hesti (bukan data aktual warung).
export const CATEGORIES_DUMMY_PAYLOAD: CategoriesSimulationPayload = {
  data: [
    {
      id: 'sim-cat-001',
      name: 'Bahan pokok',
      createdAt: '2026-12-01T08:00:00.000Z',
    },
    {
      id: 'sim-cat-002',
      name: 'Bahan segar',
      createdAt: '2026-12-01T08:05:00.000Z',
    },
    {
      id: 'sim-cat-003',
      name: 'Produk digital',
      createdAt: '2026-12-01T08:10:00.000Z',
    },
    {
      id: 'sim-cat-004',
      name: 'Minuman',
      createdAt: '2026-12-01T08:15:00.000Z',
    },
    {
      id: 'sim-cat-005',
      name: 'Kebutuhan rumah tangga',
      createdAt: '2026-12-01T08:20:00.000Z',
    },
  ],
};
