export const swaggerResponses = {
  BadRequest: {
    description: 'Input tidak valid atau JSON malformed',
    content: {
      'application/json': {
        schema: { $ref: '#/components/schemas/ErrorResponse' },
        example: {
          status: 'error',
          kode: 'BAD_REQUEST',
          kesalahan: [{ field: 'Pesan validasi field' }],
        },
      },
    },
  },
  Unauthorized: {
    description: 'Token tidak ada, tidak valid, kedaluwarsa, atau kredensial login salah',
    content: {
      'application/json': {
        schema: { $ref: '#/components/schemas/ErrorResponse' },
        example: {
          status: 'error',
          kode: 'UNAUTHORIZED',
          kesalahan: [{ message: 'Unauthorized. Silakan login terlebih dahulu.' }],
        },
      },
    },
  },
  Forbidden: {
    description: 'Akses ditolak karena peran tidak mencukupi atau akun dinonaktifkan',
    content: {
      'application/json': {
        schema: { $ref: '#/components/schemas/ErrorResponse' },
        example: {
          status: 'error',
          kode: 'FORBIDDEN',
          kesalahan: [{ message: 'Akses ditolak. Hanya Pemilik Warung yang dapat melakukan ini.' }],
        },
      },
    },
  },
  NotFound: {
    description: 'Resource tidak ditemukan',
    content: {
      'application/json': {
        schema: { $ref: '#/components/schemas/ErrorResponse' },
        example: {
          status: 'error',
          kode: 'NOT_FOUND',
          kesalahan: [{ message: 'Data tidak ditemukan' }],
        },
      },
    },
  },
  Conflict: {
    description: 'Terjadi konflik data (duplikat, kategori masih dipakai, atau stok tidak cukup)',
    content: {
      'application/json': {
        schema: { $ref: '#/components/schemas/ErrorResponse' },
        example: {
          status: 'error',
          kode: 'DUPLICATE',
          kesalahan: [{ message: 'Data sudah ada' }],
        },
      },
    },
  },
  TooManyRequests: {
    description: 'Batas permintaan (rate limit) terlampaui',
    content: {
      'application/json': {
        schema: { $ref: '#/components/schemas/ErrorResponse' },
        example: {
          status: 'error',
          kode: 'RATE_LIMITED',
          kesalahan: [{ message: 'Terlalu banyak permintaan. Coba lagi dalam beberapa menit.' }],
        },
      },
    },
  },
  ServiceUnavailable: {
    description: 'Layanan eksternal (ML Service atau LLM AI) sedang tidak tersedia',
    content: {
      'application/json': {
        schema: { $ref: '#/components/schemas/ErrorResponse' },
        example: {
          status: 'error',
          kode: 'SERVICE_UNAVAILABLE',
          kesalahan: [{ message: 'Layanan eksternal sedang tidak tersedia' }],
        },
      },
    },
  },
  InternalServerError: {
    description: 'Kesalahan internal server yang tidak terduga',
    content: {
      'application/json': {
        schema: { $ref: '#/components/schemas/ErrorResponse' },
        example: {
          status: 'error',
          kode: 'INTERNAL_SERVER_ERROR',
          kesalahan: [{ message: 'Terjadi kesalahan pada server' }],
        },
      },
    },
  },
} as const;

export const swaggerComponents = {
  securitySchemes: {
    BearerAuth: {
      type: 'http',
      scheme: 'bearer',
      bearerFormat: 'JWT',
      description: 'Masukkan JWT access token yang diperoleh dari POST /api/login atau POST /api/refresh.',
    },
  },
  responses: swaggerResponses,
  schemas: {
    ErrorResponse: {
      type: 'object',
      required: ['status', 'kode', 'kesalahan'],
      properties: {
        status: { type: 'string', example: 'error' },
        kode: {
          type: 'string',
          example: 'BAD_REQUEST',
          description:
            'Kode error stabil (BAD_REQUEST, UNAUTHORIZED, FORBIDDEN, NOT_FOUND, DUPLICATE, INSUFFICIENT_STOCK, CATEGORY_IN_USE, RATE_LIMITED, ML_SERVICE_UNAVAILABLE, AI_SERVICE_UNAVAILABLE, INTERNAL_SERVER_ERROR)',
        },
        kesalahan: {
          type: 'array',
          items: {
            type: 'object',
            additionalProperties: { type: 'string' },
          },
          example: [{ message: 'Pesan error' }],
        },
      },
    },
    HealthResponse: {
      type: 'object',
      required: ['status'],
      properties: {
        status: { type: 'string', example: 'ok' },
      },
    },
    PaginationMetadata: {
      type: 'object',
      required: ['halaman', 'limit', 'total_data', 'total_halaman'],
      properties: {
        halaman: { type: 'integer', example: 1 },
        limit: { type: 'integer', example: 20 },
        total_data: { type: 'integer', example: 42 },
        total_halaman: { type: 'integer', example: 3 },
      },
    },
    StockListMetadata: {
      type: 'object',
      required: ['halaman', 'batas', 'batasan', 'limit', 'total_data', 'total_halaman'],
      properties: {
        halaman: { type: 'integer', example: 1 },
        batas: { type: 'integer', example: 20 },
        batasan: { type: 'integer', example: 20 },
        limit: { type: 'integer', example: 20 },
        total_data: { type: 'integer', example: 12 },
        total_halaman: { type: 'integer', example: 1 },
      },
    },
    LoginRequest: {
      type: 'object',
      required: ['email', 'password'],
      properties: {
        email: { type: 'string', format: 'email', example: 'hesti@warunghesti.id' },
        password: { type: 'string', minLength: 6, example: 'hesti123@' },
      },
    },
    RegisterKeeperRequest: {
      type: 'object',
      required: ['name', 'email', 'password'],
      properties: {
        name: { type: 'string', minLength: 1, maxLength: 100, example: 'Sari Penjaga' },
        email: { type: 'string', format: 'email', maxLength: 150, example: 'sari@warunghesti.id' },
        password: { type: 'string', minLength: 6, maxLength: 128, example: 'rahasia123' },
        role: {
          type: 'string',
          enum: ['KEEPER'],
          description: 'Opsional; hanya diperbolehkan KEEPER.',
          example: 'KEEPER',
        },
      },
    },
    RefreshTokenRequest: {
      type: 'object',
      required: ['token_penyegaran'],
      properties: {
        token_penyegaran: { type: 'string', example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...' },
      },
    },
    TokenPairEnvelope: {
      type: 'object',
      required: ['pengguna'],
      properties: {
        pengguna: {
          type: 'object',
          required: ['token_akses', 'token_penyegaran'],
          properties: {
            token_akses: { type: 'string', example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...' },
            token_penyegaran: { type: 'string', example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...' },
          },
        },
      },
    },
    RegisterResponseEnvelope: {
      type: 'object',
      required: ['pengguna'],
      properties: {
        pengguna: {
          type: 'object',
          required: ['nama', 'email', 'peran'],
          properties: {
            nama: { type: 'string', example: 'Sari Penjaga' },
            email: { type: 'string', format: 'email', example: 'sari@warunghesti.id' },
            peran: { type: 'string', enum: ['KEEPER'], example: 'KEEPER' },
          },
        },
      },
    },
    UserProfileEnvelope: {
      type: 'object',
      required: ['pengguna'],
      properties: {
        pengguna: {
          type: 'object',
          required: ['id', 'nama', 'nama_pengguna', 'email', 'peran', 'aktif'],
          properties: {
            id: { type: 'integer', example: 79 },
            nama: { type: 'string', example: 'Mbak Hesti' },
            nama_pengguna: { type: 'string', example: 'Mbak Hesti' },
            email: { type: 'string', format: 'email', example: 'hesti@warunghesti.id' },
            peran: { type: 'string', enum: ['OWNER', 'KEEPER'], example: 'OWNER' },
            aktif: { type: 'boolean', example: true },
          },
        },
      },
    },
    KeeperUser: {
      type: 'object',
      required: ['id', 'nama', 'email', 'peran', 'aktif', 'dibuat_pada', 'diperbarui_pada'],
      properties: {
        id: { type: 'integer', example: 80 },
        nama: { type: 'string', example: 'Sari' },
        email: { type: 'string', format: 'email', example: 'sari@warunghesti.id' },
        peran: { type: 'string', enum: ['KEEPER'], example: 'KEEPER' },
        aktif: { type: 'boolean', example: true },
        dibuat_pada: { type: 'string', format: 'date-time', example: '2026-12-11T17:47:09.402Z' },
        diperbarui_pada: { type: 'string', format: 'date-time', example: '2026-12-14T15:15:40.431Z' },
      },
    },
    CreateKeeperRequest: {
      type: 'object',
      required: ['nama', 'email'],
      description: 'Wajib mengirim salah satu field password atau kata_sandi.',
      properties: {
        nama: { type: 'string', minLength: 1, maxLength: 100, example: 'Sari Penjaga' },
        email: { type: 'string', format: 'email', maxLength: 150, example: 'sari@warunghesti.id' },
        password: { type: 'string', minLength: 6, maxLength: 128, example: 'kasir123' },
        kata_sandi: { type: 'string', minLength: 6, maxLength: 128, example: 'kasir123' },
      },
    },
    UpdateKeeperRequest: {
      type: 'object',
      minProperties: 1,
      properties: {
        nama: { type: 'string', minLength: 1, maxLength: 100, example: 'Sari Baru' },
        email: { type: 'string', format: 'email', maxLength: 150, example: 'sari.baru@warunghesti.id' },
        password: { type: 'string', minLength: 6, maxLength: 128, example: 'baru1234' },
        kata_sandi: { type: 'string', minLength: 6, maxLength: 128, example: 'baru1234' },
        aktif: { type: 'boolean', example: true },
      },
    },
    KeeperSingleEnvelope: {
      type: 'object',
      required: ['pengguna'],
      properties: {
        pengguna: { $ref: '#/components/schemas/KeeperUser' },
      },
    },
    KeeperListEnvelope: {
      type: 'object',
      required: ['pengguna', 'metadata'],
      properties: {
        pengguna: {
          type: 'array',
          items: { $ref: '#/components/schemas/KeeperUser' },
        },
        metadata: { $ref: '#/components/schemas/PaginationMetadata' },
      },
    },
    CategoryRef: {
      type: 'object',
      required: ['id', 'nama'],
      properties: {
        id: { type: 'string', format: 'uuid', example: '7c0f6a0e-2f58-4c36-9a9b-1b8d6e0a8a11' },
        nama: { type: 'string', example: 'Beras' },
      },
    },
    CategoryItem: {
      type: 'object',
      required: ['id', 'nama', 'dibuat_pada', 'diperbarui_pada'],
      properties: {
        id: { type: 'string', format: 'uuid', example: '7c0f6a0e-2f58-4c36-9a9b-1b8d6e0a8a11' },
        nama: { type: 'string', example: 'Beras' },
        dibuat_pada: { type: 'string', format: 'date-time', example: '2026-12-01T08:30:00.000Z' },
        diperbarui_pada: { type: 'string', format: 'date-time', example: '2026-12-01T08:30:00.000Z' },
      },
    },
    CategoryInput: {
      type: 'object',
      required: ['nama'],
      properties: {
        nama: { type: 'string', minLength: 1, maxLength: 60, example: 'Beras' },
      },
    },
    CategoryUpdateInput: {
      type: 'object',
      minProperties: 1,
      properties: {
        nama: { type: 'string', minLength: 1, maxLength: 60, example: 'Beras Premium' },
      },
    },
    CategorySingleEnvelope: {
      type: 'object',
      required: ['kategori'],
      properties: {
        kategori: { $ref: '#/components/schemas/CategoryItem' },
      },
    },
    CategoryListEnvelope: {
      type: 'object',
      required: ['kategori', 'meta'],
      properties: {
        kategori: {
          type: 'array',
          items: { $ref: '#/components/schemas/CategoryItem' },
        },
        meta: { $ref: '#/components/schemas/PaginationMetadata' },
      },
    },
    ProductItem: {
      type: 'object',
      required: [
        'id',
        'nama',
        'kategori',
        'satuan',
        'pemasok',
        'harga_beli',
        'harga_jual',
        'jumlah_stok',
        'stok_minimum',
        'status_stok',
        'status_stok_label',
        'jenis_persediaan',
        'gambar_id',
        'gambar_url',
        'aktif',
        'dibuat_pada',
        'diperbarui_pada',
      ],
      properties: {
        id: { type: 'string', format: 'uuid', example: '3f1d2c4e-8a1b-4d2e-9a77-5c0e8f1a2b33' },
        nama: { type: 'string', example: 'Beras Premium 5 kg' },
        kategori: { $ref: '#/components/schemas/CategoryRef' },
        satuan: { type: 'string', example: 'sak' },
        pemasok: { type: 'string', nullable: true, example: 'Agen Beras Jaya' },
        harga_beli: { type: 'integer', minimum: 0, example: 65000 },
        harga_jual: { type: 'integer', minimum: 0, example: 72000 },
        jumlah_stok: { type: 'number', minimum: 0, example: 10 },
        stok_minimum: { type: 'number', minimum: 0, example: 3 },
        status_stok: { type: 'string', nullable: true, enum: ['NORMAL', 'LOW', 'OUT_OF_STOCK', null], example: 'NORMAL' },
        status_stok_label: { type: 'string', nullable: true, enum: ['Normal', 'Menipis', 'Habis', null], example: 'Normal' },
        jenis_persediaan: { type: 'string', enum: ['fisik', 'non-fisik'], example: 'fisik' },
        gambar_id: { type: 'string', nullable: true, example: 'products/1797663207576-899819884.png' },
        gambar_url: { type: 'string', nullable: true, example: '/uploads/products/1797663207576-899819884.png' },
        aktif: { type: 'boolean', example: true },
        dibuat_pada: { type: 'string', format: 'date-time', example: '2026-12-01T08:30:00.000Z' },
        diperbarui_pada: { type: 'string', format: 'date-time', example: '2026-12-01T08:30:00.000Z' },
      },
    },
    UpdateProductRequest: {
      type: 'object',
      minProperties: 1,
      description: 'Field jumlah_stok tidak diperbolehkan di endpoint ini; gunakan /api/stock-movements atau /api/stock-adjustments.',
      properties: {
        nama: { type: 'string', minLength: 1, maxLength: 120, example: 'Beras Pulen 5 kg' },
        id_kategori: { type: 'string', format: 'uuid', example: '7c0f6a0e-2f58-4c36-9a9b-1b8d6e0a8a11' },
        satuan: { type: 'string', minLength: 1, maxLength: 20, example: 'sak' },
        pemasok: { type: 'string', nullable: true, maxLength: 100, example: 'CV Padi Makmur' },
        harga_beli: { type: 'integer', minimum: 0, example: 65500 },
        harga_jual: { type: 'integer', minimum: 0, example: 73000 },
        stok_minimum: { type: 'number', minimum: 0, example: 5 },
        jenis_persediaan: { type: 'string', enum: ['fisik', 'non-fisik'], example: 'fisik' },
        aktif: { type: 'boolean', example: true },
      },
    },
    ProductSingleEnvelope: {
      type: 'object',
      required: ['produk'],
      properties: {
        produk: { $ref: '#/components/schemas/ProductItem' },
      },
    },
    ProductListEnvelope: {
      type: 'object',
      required: ['produk', 'metadata'],
      properties: {
        produk: {
          type: 'array',
          items: { $ref: '#/components/schemas/ProductItem' },
        },
        metadata: { $ref: '#/components/schemas/PaginationMetadata' },
      },
    },
    CreateStockMovementRequest: {
      type: 'object',
      required: ['id_produk', 'jenis_pergerakan', 'jumlah'],
      properties: {
        id_produk: { type: 'string', format: 'uuid', example: '3f1d2c4e-8a1b-4d2e-9a77-5c0e8f1a2b33' },
        jenis_pergerakan: {
          type: 'string',
          enum: ['IN', 'OUT', 'MASUK', 'KELUAR'],
          example: 'IN',
        },
        jumlah: { type: 'number', exclusiveMinimum: 0, example: 10 },
        catatan: { type: 'string', maxLength: 255, example: 'Restock dari agen pagi' },
      },
    },
    StockAdjustmentRequest: {
      type: 'object',
      required: ['id_produk', 'jumlah_baru', 'alasan'],
      properties: {
        id_produk: { type: 'string', format: 'uuid', example: '3f1d2c4e-8a1b-4d2e-9a77-5c0e8f1a2b33' },
        jumlah_baru: { type: 'number', minimum: 0, example: 8 },
        alasan: { type: 'string', minLength: 1, maxLength: 255, example: 'Hasil stock opname mingguan' },
      },
    },
    StockMovementItem: {
      type: 'object',
      required: [
        'id',
        'produk',
        'jenis_pergerakan',
        'tipe',
        'jumlah',
        'jumlah_sebelum',
        'jumlah_sesudah',
        'status_stok_setelah',
        'catatan',
        'dibuat_oleh',
        'dibuat_pada',
        'tanggal_dibuat',
      ],
      properties: {
        id: { type: 'string', format: 'uuid', example: '8a112233-4455-4666-8777-889900112233' },
        produk: {
          type: 'object',
          required: ['id', 'nama', 'satuan'],
          properties: {
            id: { type: 'string', format: 'uuid', example: '3f1d2c4e-8a1b-4d2e-9a77-5c0e8f1a2b33' },
            nama: { type: 'string', example: 'Beras Premium 5 kg' },
            satuan: { type: 'string', example: 'sak' },
          },
        },
        jenis_pergerakan: { type: 'string', enum: ['AWAL', 'MASUK', 'KELUAR', 'PENYESUAIAN'], example: 'MASUK' },
        tipe: { type: 'string', enum: ['INITIAL', 'IN', 'OUT', 'ADJUSTMENT'], example: 'IN' },
        jumlah: { type: 'number', example: 10 },
        jumlah_sebelum: { type: 'number', example: 2 },
        jumlah_sesudah: { type: 'number', example: 12 },
        status_stok_setelah: { type: 'string', nullable: true, enum: ['NORMAL', 'LOW', 'OUT_OF_STOCK', null], example: 'NORMAL' },
        catatan: { type: 'string', nullable: true, example: 'Restock dari agen pagi' },
        dibuat_oleh: {
          type: 'object',
          required: ['id', 'nama_pengguna', 'peran'],
          properties: {
            id: { type: 'integer', example: 79 },
            nama_pengguna: { type: 'string', example: 'Mbak Hesti' },
            peran: { type: 'string', enum: ['OWNER', 'KEEPER'], example: 'OWNER' },
          },
        },
        dibuat_pada: { type: 'string', format: 'date-time', example: '2026-12-19T06:53:27.706Z' },
        tanggal_dibuat: { type: 'string', format: 'date-time', example: '2026-12-19T06:53:27.706Z' },
      },
    },
    StockMovementSingleEnvelope: {
      type: 'object',
      required: ['pergerakan_stok'],
      properties: {
        pergerakan_stok: { $ref: '#/components/schemas/StockMovementItem' },
      },
    },
    StockMovementListEnvelope: {
      type: 'object',
      required: ['pergerakan_stok', 'metadata'],
      properties: {
        pergerakan_stok: {
          type: 'array',
          items: { $ref: '#/components/schemas/StockMovementItem' },
        },
        metadata: { $ref: '#/components/schemas/StockListMetadata' },
      },
    },
    StockSummaryEnvelope: {
      type: 'object',
      required: ['ringkasan_stok'],
      properties: {
        ringkasan_stok: {
          type: 'object',
          required: ['total_produk', 'jumlah_normal', 'jumlah_stok_rendah', 'jumlah_stok_habis', 'waktu_dibuat'],
          properties: {
            total_produk: { type: 'integer', example: 120 },
            jumlah_normal: { type: 'integer', example: 98 },
            jumlah_stok_rendah: { type: 'integer', example: 15 },
            jumlah_stok_habis: { type: 'integer', example: 7 },
            waktu_dibuat: { type: 'string', format: 'date-time', example: '2026-12-19T08:30:00.000Z' },
          },
        },
      },
    },
    RestockItem: {
      type: 'object',
      required: [
        'id_produk',
        'nama',
        'kategori',
        'satuan',
        'pemasok',
        'harga_beli',
        'jumlah_stok',
        'stok_minimum',
        'selisih_ke_stok_minimum',
        'status_stok',
        'status_stok_kode',
      ],
      properties: {
        id_produk: { type: 'string', format: 'uuid', example: '3f1d2c4e-8a1b-4d2e-9a77-5c0e8f1a2b33' },
        nama: { type: 'string', example: 'Beras Premium 5 kg' },
        kategori: { $ref: '#/components/schemas/CategoryRef' },
        satuan: { type: 'string', example: 'sak' },
        pemasok: { type: 'string', nullable: true, example: 'CV Padi Makmur' },
        harga_beli: { type: 'integer', minimum: 0, example: 65500 },
        jumlah_stok: { type: 'number', example: 2 },
        stok_minimum: { type: 'number', example: 5 },
        selisih_ke_stok_minimum: { type: 'number', example: -3 },
        status_stok: { type: 'string', enum: ['HABIS', 'MENIPIS'], example: 'MENIPIS' },
        status_stok_kode: { type: 'string', enum: ['OUT_OF_STOCK', 'LOW'], example: 'LOW' },
      },
    },
    RestockListEnvelope: {
      type: 'object',
      required: ['daftar_pengisian_ulang_stok', 'metadata'],
      properties: {
        daftar_pengisian_ulang_stok: {
          type: 'array',
          items: { $ref: '#/components/schemas/RestockItem' },
        },
        metadata: { $ref: '#/components/schemas/StockListMetadata' },
      },
    },
    MlServiceStatusEnvelope: {
      type: 'object',
      required: ['ml_service'],
      properties: {
        ml_service: {
          type: 'object',
          required: [
            'status',
            'model_loaded',
            'model_name',
            'model_version',
            'algorithm',
            'n_clusters',
            'cluster_mapping',
            'recommendations',
            'limitations',
          ],
          properties: {
            status: { type: 'string', example: 'ready' },
            model_loaded: { type: 'boolean', example: true },
            model_name: { type: 'string', example: 'warung_stock_risk_kmeans' },
            model_version: { type: 'string', example: '1.0.0' },
            algorithm: { type: 'string', example: 'KMeans (scikit-learn)' },
            n_clusters: { type: 'integer', example: 3 },
            cluster_mapping: {
              type: 'object',
              additionalProperties: { type: 'string' },
              example: { '0': 'Waspada', '1': 'Aman', '2': 'Kritis' },
            },
            recommendations: {
              type: 'object',
              additionalProperties: { type: 'string' },
              example: {
                Kritis: 'Stok di bawah batas minimum. Prioritaskan restock segera.',
                Waspada: 'Stok di atas batas minimum dengan cadangan terbatas. Pantau dan siapkan pemesanan berikutnya.',
                Aman: 'Cadangan stok besar. Tunda restock; periksa kemungkinan overstock.',
              },
            },
            limitations: {
              type: 'array',
              items: { type: 'string' },
            },
          },
        },
      },
    },
    MlClusteringFeatures: {
      type: 'object',
      required: ['rasio_stok_minimum', 'selisih_stok'],
      properties: {
        rasio_stok_minimum: { type: 'number', example: 0.4 },
        selisih_stok: { type: 'number', example: -3 },
      },
    },
    ProductStockRiskItem: {
      type: 'object',
      required: [
        'id_produk',
        'nama',
        'kategori',
        'satuan',
        'pemasok',
        'harga_beli',
        'harga_jual',
        'jumlah_stok',
        'stok_minimum',
        'status_stok',
        'jenis_persediaan',
        'cluster_id',
        'risk_category',
        'recommendation',
        'features',
        'distance_to_centroid',
        'outside_training_range',
      ],
      properties: {
        id_produk: { type: 'string', format: 'uuid', example: '3f1d2c4e-8a1b-4d2e-9a77-5c0e8f1a2b33' },
        nama: { type: 'string', example: 'Beras Premium 5 kg' },
        kategori: { $ref: '#/components/schemas/CategoryRef' },
        satuan: { type: 'string', example: 'sak' },
        pemasok: { type: 'string', nullable: true, example: 'CV Padi Makmur' },
        harga_beli: { type: 'integer', example: 65500 },
        harga_jual: { type: 'integer', example: 72000 },
        jumlah_stok: { type: 'number', example: 2 },
        stok_minimum: { type: 'number', example: 5 },
        status_stok: { type: 'string', nullable: true, enum: ['NORMAL', 'LOW', 'OUT_OF_STOCK', null], example: 'LOW' },
        jenis_persediaan: { type: 'string', enum: ['fisik', 'non-fisik'], example: 'fisik' },
        cluster_id: { type: 'integer', nullable: true, example: 2 },
        risk_category: {
          type: 'string',
          enum: ['Kritis', 'Waspada', 'Aman', 'Tidak Berlaku', 'Belum Dikonfigurasi'],
          example: 'Kritis',
        },
        recommendation: { type: 'string', example: 'Stok di bawah batas minimum. Prioritaskan restock segera.' },
        features: { allOf: [{ $ref: '#/components/schemas/MlClusteringFeatures' }], nullable: true },
        distance_to_centroid: { type: 'number', nullable: true, example: 0.2595 },
        outside_training_range: { type: 'boolean', nullable: true, example: false },
      },
    },
    StockRiskSummary: {
      type: 'object',
      required: ['total_produk', 'kritis', 'waspada', 'aman', 'tidak_berlaku', 'belum_dikonfigurasi'],
      properties: {
        total_produk: { type: 'integer', example: 7 },
        kritis: { type: 'integer', example: 2 },
        waspada: { type: 'integer', example: 1 },
        aman: { type: 'integer', example: 4 },
        tidak_berlaku: { type: 'integer', example: 0 },
        belum_dikonfigurasi: { type: 'integer', example: 0 },
      },
    },
    StockRiskListEnvelope: {
      type: 'object',
      required: ['ringkasan', 'produk', 'model_version', 'waktu_analisis'],
      properties: {
        ringkasan: { $ref: '#/components/schemas/StockRiskSummary' },
        produk: {
          type: 'array',
          items: { $ref: '#/components/schemas/ProductStockRiskItem' },
        },
        model_version: { type: 'string', nullable: true, example: '1.0.0' },
        waktu_analisis: { type: 'string', format: 'date-time', example: '2026-12-18T17:47:23.079Z' },
      },
    },
    SingleProductRiskEnvelope: {
      type: 'object',
      required: ['analisis_risiko', 'model_version', 'waktu_analisis'],
      properties: {
        analisis_risiko: { $ref: '#/components/schemas/ProductStockRiskItem' },
        model_version: { type: 'string', nullable: true, example: '1.0.0' },
        waktu_analisis: { type: 'string', format: 'date-time', example: '2026-12-18T17:47:22.981Z' },
      },
    },
    AiChatRequest: {
      type: 'object',
      description: 'Wajib mengirim pesan atau message (1-500 karakter). id_percakapan / conversationId opsional untuk melanjutkan sesi.',
      properties: {
        id_percakapan: { type: 'string', format: 'uuid', nullable: true },
        conversationId: { type: 'string', format: 'uuid', nullable: true },
        pesan: { type: 'string', minLength: 1, maxLength: 500, example: 'Barang apa saja yang stoknya menipis?' },
        message: { type: 'string', minLength: 1, maxLength: 500 },
      },
    },
    AiStructuredDataItem: {
      type: 'object',
      required: ['sumber', 'tipe', 'data'],
      properties: {
        sumber: { type: 'string', example: 'get_restock_list' },
        tipe: {
          type: 'string',
          enum: [
            'daftar_produk',
            'detail_produk',
            'ringkasan_stok',
            'daftar_restock',
            'riwayat_pergerakan',
            'daftar_kategori',
            'analisis_risiko_stok',
            'analisis_risiko_produk',
            'status_ml',
          ],
          example: 'daftar_restock',
        },
        ringkasan: { description: 'Opsional, terisi pada analisis_risiko_stok' },
        data: { description: 'Payload data terstruktur hasil pemanggilan tool untuk rendering tabel/kartu di frontend' },
      },
    },
    AiChatResponse: {
      type: 'object',
      required: ['id_percakapan', 'judul', 'balasan', 'tool_digunakan', 'data_terstruktur'],
      properties: {
        id_percakapan: { type: 'string', format: 'uuid', example: 'bec90bd0-2bd5-4319-a6d0-2607c9422b4d' },
        judul: { type: 'string', example: 'Barang apa saja yang stoknya menipis?' },
        balasan: { type: 'string', example: 'Saat ini ada 2 produk berstatus menipis...' },
        tool_digunakan: {
          type: 'array',
          items: { type: 'string' },
          example: ['get_restock_list'],
        },
        data_terstruktur: {
          type: 'array',
          items: { $ref: '#/components/schemas/AiStructuredDataItem' },
        },
      },
    },
    AiConversationSummary: {
      type: 'object',
      required: ['id', 'judul', 'dibuat_pada', 'diperbarui_pada'],
      properties: {
        id: { type: 'string', format: 'uuid', example: 'bec90bd0-2bd5-4319-a6d0-2607c9422b4d' },
        judul: { type: 'string', example: 'Barang apa saja yang stoknya menipis?' },
        dibuat_pada: { type: 'string', format: 'date-time' },
        diperbarui_pada: { type: 'string', format: 'date-time' },
      },
    },
    AiConversationListEnvelope: {
      type: 'object',
      required: ['percakapan', 'metadata'],
      properties: {
        percakapan: {
          type: 'array',
          items: { $ref: '#/components/schemas/AiConversationSummary' },
        },
        metadata: { $ref: '#/components/schemas/PaginationMetadata' },
      },
    },
    AiMessageItem: {
      type: 'object',
      required: ['id', 'peran', 'konten', 'nama_tool', 'data_tool', 'dibuat_pada'],
      properties: {
        id: { type: 'string', format: 'uuid' },
        peran: { type: 'string', enum: ['USER', 'ASSISTANT', 'TOOL'], example: 'ASSISTANT' },
        konten: { type: 'string' },
        nama_tool: { type: 'string', nullable: true, example: null },
        data_tool: { nullable: true },
        data_terstruktur: {
          type: 'array',
          description: 'Hanya disertakan pada pesan dengan peran ASSISTANT',
          items: { $ref: '#/components/schemas/AiStructuredDataItem' },
        },
        dibuat_pada: { type: 'string', format: 'date-time' },
      },
    },
    AiConversationMessagesEnvelope: {
      type: 'object',
      required: ['percakapan', 'pesan'],
      properties: {
        percakapan: { $ref: '#/components/schemas/AiConversationSummary' },
        pesan: {
          type: 'array',
          items: { $ref: '#/components/schemas/AiMessageItem' },
        },
      },
    },
  },
} as const;
