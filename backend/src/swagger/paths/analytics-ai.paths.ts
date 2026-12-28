import {
  bearerSecurity,
  jsonContent,
  jsonResponse,
  paginationQueryParams,
  pickErrors,
  uuidPathParam,
} from '../helpers.ts';

export const analyticsAiPaths = {
  '/api/analytics/ml-status': {
    get: {
      tags: ['Analytics & ML'],
      summary: 'Status dan metadata model ML Service',
      security: bearerSecurity,
      responses: {
        200: jsonResponse('Informasi status dan model ML Service', 'MlServiceStatusEnvelope'),
        ...pickErrors(401, 403, 503),
      },
    },
  },
  '/api/analytics/stock-risk': {
    get: {
      tags: ['Analytics & ML'],
      summary: 'Analisis risiko stok seluruh produk aktif via ML Service',
      security: bearerSecurity,
      parameters: [
        {
          name: 'id_kategori',
          in: 'query',
          required: false,
          schema: { type: 'string', format: 'uuid' },
        },
        {
          name: 'risk_category',
          in: 'query',
          required: false,
          schema: {
            type: 'string',
            enum: ['Kritis', 'Waspada', 'Aman', 'Tidak Berlaku', 'Belum Dikonfigurasi'],
          },
        },
      ],
      responses: {
        200: jsonResponse('Hasil analisis risiko stok', 'StockRiskListEnvelope'),
        ...pickErrors(400, 401, 403, 503),
      },
    },
  },
  '/api/analytics/stock-risk/{id}': {
    get: {
      tags: ['Analytics & ML'],
      summary: 'Analisis risiko stok satu produk via ML Service',
      security: bearerSecurity,
      parameters: [uuidPathParam('UUID produk')],
      responses: {
        200: jsonResponse('Hasil analisis risiko produk', 'SingleProductRiskEnvelope'),
        ...pickErrors(400, 401, 403, 404, 503),
      },
    },
  },
  '/api/ai/chat': {
    post: {
      tags: ['AI Assistant'],
      summary: 'Kirim pesan ke AI Assistant operasional warung',
      description: 'Mendukung function calling read-only ke database dan ML Service serta mengembalikan `data_terstruktur`. Dibatasi rate limit per pengguna (default 20/menit).',
      security: bearerSecurity,
      requestBody: {
        required: true,
        content: jsonContent('AiChatRequest'),
      },
      responses: {
        200: jsonResponse('Balasan AI Assistant dan data terstruktur', 'AiChatResponse'),
        ...pickErrors(400, 401, 403, 404, 429, 503),
      },
    },
  },
  '/api/ai/conversations': {
    get: {
      tags: ['AI Assistant'],
      summary: 'Daftar percakapan AI milik pengguna login',
      security: bearerSecurity,
      parameters: [...paginationQueryParams],
      responses: {
        200: jsonResponse('Daftar percakapan AI', 'AiConversationListEnvelope'),
        ...pickErrors(400, 401, 403, 429),
      },
    },
  },
  '/api/ai/conversations/{id}/messages': {
    get: {
      tags: ['AI Assistant'],
      summary: 'Riwayat pesan dan data terstruktur dalam satu percakapan',
      security: bearerSecurity,
      parameters: [uuidPathParam('UUID percakapan AI')],
      responses: {
        200: jsonResponse('Detail percakapan dan daftar pesan', 'AiConversationMessagesEnvelope'),
        ...pickErrors(400, 401, 403, 404, 429),
      },
    },
  },
  '/api/ai/conversations/{id}': {
    delete: {
      tags: ['AI Assistant'],
      summary: 'Hapus percakapan AI milik pengguna login',
      security: bearerSecurity,
      parameters: [uuidPathParam('UUID percakapan AI')],
      responses: {
        204: { description: 'Percakapan berhasil dihapus' },
        ...pickErrors(400, 401, 403, 404, 429),
      },
    },
  },
} as const;
