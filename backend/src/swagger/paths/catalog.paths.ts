import {
  bearerSecurity,
  jsonContent,
  jsonResponse,
  paginationQueryParams,
  pickErrors,
  uuidPathParam,
} from '../helpers.ts';

export const catalogPaths = {
  '/api/categories': {
    get: {
      tags: ['Categories'],
      summary: 'Daftar kategori produk',
      security: bearerSecurity,
      parameters: [...paginationQueryParams],
      responses: {
        200: jsonResponse('Daftar kategori beserta metadata `meta`', 'CategoryListEnvelope'),
        ...pickErrors(400, 401, 403),
      },
    },
    post: {
      tags: ['Categories'],
      summary: 'Tambah kategori baru (khusus OWNER)',
      security: bearerSecurity,
      requestBody: {
        required: true,
        content: jsonContent('CategoryInput'),
      },
      responses: {
        201: jsonResponse('Kategori berhasil dibuat', 'CategorySingleEnvelope'),
        ...pickErrors(400, 401, 403, 409),
      },
    },
  },
  '/api/categories/{id}': {
    patch: {
      tags: ['Categories'],
      summary: 'Ubah nama kategori (khusus OWNER)',
      security: bearerSecurity,
      parameters: [uuidPathParam('UUID kategori')],
      requestBody: {
        required: true,
        content: jsonContent('CategoryUpdateInput'),
      },
      responses: {
        200: jsonResponse('Kategori berhasil diperbarui', 'CategorySingleEnvelope'),
        ...pickErrors(400, 401, 403, 404, 409),
      },
    },
    delete: {
      tags: ['Categories'],
      summary: 'Hapus kategori (khusus OWNER)',
      description: 'Ditolak `409 CATEGORY_IN_USE` apabila masih terdapat produk pada kategori tersebut.',
      security: bearerSecurity,
      parameters: [uuidPathParam('UUID kategori')],
      responses: {
        204: { description: 'Kategori berhasil dihapus' },
        ...pickErrors(400, 401, 403, 404, 409),
      },
    },
  },
  '/api/products': {
    get: {
      tags: ['Products'],
      summary: 'Daftar dan pencarian produk',
      security: bearerSecurity,
      parameters: [
        {
          name: 'q',
          in: 'query',
          required: false,
          description: 'Kata kunci nama produk (case-insensitive, maks 100 karakter)',
          schema: { type: 'string', maxLength: 100 },
        },
        {
          name: 'id_kategori',
          in: 'query',
          required: false,
          description: 'Filter berdasarkan UUID kategori',
          schema: { type: 'string', format: 'uuid' },
        },
        {
          name: 'status_stok',
          in: 'query',
          required: false,
          description: 'Filter berdasarkan status stok',
          schema: { type: 'string', enum: ['NORMAL', 'LOW', 'OUT_OF_STOCK'] },
        },
        {
          name: 'aktif',
          in: 'query',
          required: false,
          description: 'Filter produk aktif/nonaktif (`false`/`all` hanya terlihat oleh OWNER)',
          schema: { type: 'string', enum: ['true', 'false', 'all'], default: 'true' },
        },
        {
          name: 'sort',
          in: 'query',
          required: false,
          description: 'Urutkan: `nama`, `jumlah_stok`, `harga_beli`, `harga_jual`, `diperbarui_pada` (awalan `-` untuk descending)',
          schema: { type: 'string', example: '-harga_beli' },
        },
        ...paginationQueryParams,
      ],
      responses: {
        200: jsonResponse('Daftar produk', 'ProductListEnvelope'),
        ...pickErrors(400, 401, 403),
      },
    },
    post: {
      tags: ['Products'],
      summary: 'Tambah produk baru (khusus OWNER)',
      description: 'Menggunakan `multipart/form-data`. Jika `jumlah_stok_awal > 0`, backend otomatis mencatat pergerakan stok `INITIAL`. Upload gambar mendukung JPEG/PNG maksimal 5 MB ke S3 atau fallback `/uploads`.',
      security: bearerSecurity,
      requestBody: {
        required: true,
        content: {
          'multipart/form-data': {
            schema: {
              type: 'object',
              required: ['nama', 'id_kategori', 'satuan', 'harga_beli', 'harga_jual', 'stok_minimum'],
              properties: {
                nama: { type: 'string', minLength: 1, maxLength: 120, example: 'Beras Premium 5 kg' },
                id_kategori: { type: 'string', format: 'uuid', example: '7c0f6a0e-2f58-4c36-9a9b-1b8d6e0a8a11' },
                satuan: { type: 'string', minLength: 1, maxLength: 20, example: 'sak' },
                pemasok: { type: 'string', nullable: true, maxLength: 100, example: 'Agen Beras Jaya' },
                harga_beli: { type: 'integer', minimum: 0, example: 65000 },
                harga_jual: { type: 'integer', minimum: 0, example: 72000 },
                stok_minimum: { type: 'number', minimum: 0, example: 3 },
                jumlah_stok_awal: { type: 'number', minimum: 0, example: 10 },
                jenis_persediaan: { type: 'string', enum: ['fisik', 'non-fisik'], default: 'fisik' },
                gambar: { type: 'string', format: 'binary', description: 'File gambar produk JPEG/PNG maks 5 MB (opsional)' },
                gambar_produk: { type: 'string', format: 'binary', description: 'Alias field file gambar (opsional)' },
              },
            },
          },
        },
      },
      responses: {
        201: jsonResponse('Produk berhasil dibuat', 'ProductSingleEnvelope'),
        ...pickErrors(400, 401, 403, 404, 409),
      },
    },
  },
  '/api/products/{id}': {
    get: {
      tags: ['Products'],
      summary: 'Detail satu produk',
      security: bearerSecurity,
      parameters: [uuidPathParam('UUID produk')],
      responses: {
        200: jsonResponse('Detail produk', 'ProductSingleEnvelope'),
        ...pickErrors(400, 401, 403, 404),
      },
    },
    patch: {
      tags: ['Products'],
      summary: 'Ubah data produk (khusus OWNER)',
      security: bearerSecurity,
      parameters: [uuidPathParam('UUID produk')],
      requestBody: {
        required: true,
        content: jsonContent('UpdateProductRequest'),
      },
      responses: {
        200: jsonResponse('Produk berhasil diperbarui', 'ProductSingleEnvelope'),
        ...pickErrors(400, 401, 403, 404, 409),
      },
    },
    delete: {
      tags: ['Products'],
      summary: 'Soft delete produk (khusus OWNER)',
      security: bearerSecurity,
      parameters: [uuidPathParam('UUID produk')],
      responses: {
        204: { description: 'Produk berhasil dinonaktifkan' },
        ...pickErrors(400, 401, 403, 404),
      },
    },
  },
} as const;
