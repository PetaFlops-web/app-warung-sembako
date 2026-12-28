import {
  bearerSecurity,
  intIdPathParam,
  jsonContent,
  jsonResponse,
  paginationQueryParams,
  pickErrors,
} from '../helpers.ts';

export const usersPaths = {
  '/api/users': {
    get: {
      tags: ['Users (Keeper Management)'],
      summary: 'Daftar akun KEEPER (khusus OWNER)',
      security: bearerSecurity,
      parameters: [
        {
          name: 'q',
          in: 'query',
          required: false,
          description: 'Cari berdasarkan nama atau email (maks 100 karakter)',
          schema: { type: 'string', maxLength: 100 },
        },
        {
          name: 'aktif',
          in: 'query',
          required: false,
          description: 'Filter status aktif akun (`true`, `false`, atau `all`)',
          schema: { type: 'string', enum: ['true', 'false', 'all'] },
        },
        ...paginationQueryParams,
      ],
      responses: {
        200: jsonResponse('Daftar akun KEEPER', 'KeeperListEnvelope'),
        ...pickErrors(400, 401, 403),
      },
    },
    post: {
      tags: ['Users (Keeper Management)'],
      summary: 'Buat akun KEEPER baru (khusus OWNER)',
      security: bearerSecurity,
      requestBody: {
        required: true,
        content: jsonContent('CreateKeeperRequest'),
      },
      responses: {
        201: jsonResponse('Akun KEEPER berhasil dibuat', 'KeeperSingleEnvelope'),
        ...pickErrors(400, 401, 403, 409),
      },
    },
  },
  '/api/users/{id}': {
    get: {
      tags: ['Users (Keeper Management)'],
      summary: 'Detail akun KEEPER (khusus OWNER)',
      security: bearerSecurity,
      parameters: [intIdPathParam('ID pengguna KEEPER (integer positif)')],
      responses: {
        200: jsonResponse('Detail akun KEEPER', 'KeeperSingleEnvelope'),
        ...pickErrors(400, 401, 403, 404),
      },
    },
    patch: {
      tags: ['Users (Keeper Management)'],
      summary: 'Ubah data, reset password, atau ubah status aktif KEEPER (khusus OWNER)',
      description: 'Jika `aktif` diubah ke `false`, seluruh refresh token aktif KEEPER otomatis dicabut dan akses langsung diblokir.',
      security: bearerSecurity,
      parameters: [intIdPathParam('ID pengguna KEEPER (integer positif)')],
      requestBody: {
        required: true,
        content: jsonContent('UpdateKeeperRequest'),
      },
      responses: {
        200: jsonResponse('Akun KEEPER berhasil diperbarui', 'KeeperSingleEnvelope'),
        ...pickErrors(400, 401, 403, 404, 409),
      },
    },
    delete: {
      tags: ['Users (Keeper Management)'],
      summary: 'Soft delete (nonaktifkan) akun KEEPER (khusus OWNER)',
      description: 'Menyetel `isActive = false` dan mencabut seluruh refresh token aktif sehingga sesi langsung terblokir.',
      security: bearerSecurity,
      parameters: [intIdPathParam('ID pengguna KEEPER (integer positif)')],
      responses: {
        204: { description: 'Akun KEEPER berhasil dinonaktifkan' },
        ...pickErrors(400, 401, 403, 404),
      },
    },
  },
} as const;
