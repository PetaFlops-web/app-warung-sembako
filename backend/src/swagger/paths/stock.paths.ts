import { bearerSecurity, jsonContent, jsonResponse, pickErrors } from '../helpers.ts';

const stockPaginationParams = [
  {
    name: 'halaman',
    in: 'query',
    required: false,
    schema: { type: 'integer', minimum: 1, default: 1 },
  },
  {
    name: 'batasan',
    in: 'query',
    required: false,
    description: 'Batas item per halaman (1-100, default 20)',
    schema: { type: 'integer', minimum: 1, maximum: 100, default: 20 },
  },
  {
    name: 'limit',
    in: 'query',
    required: false,
    description: 'Alias dari `batasan`',
    schema: { type: 'integer', minimum: 1, maximum: 100, default: 20 },
  },
] as const;

export const stockPaths = {
  '/api/stock-movements': {
    post: {
      tags: ['Stock & Restock'],
      summary: 'Catat pergerakan stok masuk (IN) atau keluar (OUT)',
      description: 'Hanya berlaku untuk produk aktif dengan `jenis_persediaan: "fisik"`.',
      security: bearerSecurity,
      requestBody: {
        required: true,
        content: jsonContent('CreateStockMovementRequest'),
      },
      responses: {
        201: jsonResponse('Pergerakan stok berhasil dicatat', 'StockMovementSingleEnvelope'),
        ...pickErrors(400, 401, 403, 404, 409),
      },
    },
    get: {
      tags: ['Stock & Restock'],
      summary: 'Riwayat pergerakan stok',
      security: bearerSecurity,
      parameters: [
        {
          name: 'id_produk',
          in: 'query',
          required: false,
          schema: { type: 'string', format: 'uuid' },
        },
        {
          name: 'jenis_pergerakan',
          in: 'query',
          required: false,
          schema: {
            type: 'string',
            enum: ['INITIAL', 'IN', 'OUT', 'ADJUSTMENT', 'AWAL', 'MASUK', 'KELUAR', 'PENYESUAIAN'],
          },
        },
        {
          name: 'dibuat_oleh',
          in: 'query',
          required: false,
          description: 'Filter ID pengguna pembuat riwayat',
          schema: { type: 'integer' },
        },
        {
          name: 'from',
          in: 'query',
          required: false,
          description: 'Tanggal awal filter (ISO 8601)',
          schema: { type: 'string', format: 'date-time' },
        },
        {
          name: 'to',
          in: 'query',
          required: false,
          description: 'Tanggal akhir filter (ISO 8601)',
          schema: { type: 'string', format: 'date-time' },
        },
        ...stockPaginationParams,
      ],
      responses: {
        200: jsonResponse('Daftar riwayat pergerakan stok', 'StockMovementListEnvelope'),
        ...pickErrors(400, 401, 403),
      },
    },
  },
  '/api/stock-adjustments': {
    post: {
      tags: ['Stock & Restock'],
      summary: 'Penyesuaian stok manual berdasarkan opname (khusus OWNER)',
      security: bearerSecurity,
      requestBody: {
        required: true,
        content: jsonContent('StockAdjustmentRequest'),
      },
      responses: {
        201: jsonResponse('Penyesuaian stok berhasil dicatat sebagai ADJUSTMENT', 'StockMovementSingleEnvelope'),
        ...pickErrors(400, 401, 403, 404),
      },
    },
  },
  '/api/stock/summary': {
    get: {
      tags: ['Stock & Restock'],
      summary: 'Ringkasan status stok produk fisik aktif',
      security: bearerSecurity,
      responses: {
        200: jsonResponse('Ringkasan stok saat ini', 'StockSummaryEnvelope'),
        ...pickErrors(401, 403),
      },
    },
  },
  '/api/restock-list': {
    get: {
      tags: ['Stock & Restock'],
      summary: 'Daftar pengisian ulang stok (real-time)',
      description: 'Menampilkan produk `fisik` aktif dengan stok <= stok minimum, diurutkan dari habis (`OUT_OF_STOCK`), menipis (`LOW`), lalu nama.',
      security: bearerSecurity,
      parameters: [
        {
          name: 'id_kategori',
          in: 'query',
          required: false,
          schema: { type: 'string', format: 'uuid' },
        },
        {
          name: 'status_stok',
          in: 'query',
          required: false,
          schema: { type: 'string', enum: ['LOW', 'MENIPIS', 'OUT_OF_STOCK', 'HABIS'] },
        },
        ...stockPaginationParams,
      ],
      responses: {
        200: jsonResponse('Daftar produk yang perlu diisi ulang', 'RestockListEnvelope'),
        ...pickErrors(400, 401, 403),
      },
    },
  },
} as const;
