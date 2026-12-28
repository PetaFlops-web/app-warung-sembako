import { bearerSecurity, jsonContent, jsonResponse, pickErrors } from '../helpers.ts';

export const authPaths = {
  '/api/health': {
    get: {
      tags: ['Health'],
      summary: 'Cek status server backend',
      responses: {
        200: jsonResponse('Server aktif', 'HealthResponse'),
      },
    },
  },
  '/api/login': {
    post: {
      tags: ['Auth'],
      summary: 'Login pengguna (OWNER / KEEPER)',
      description: 'Dibatasi 10 permintaan per 15 menit per IP (`loginLimiter`). Akun nonaktif ditolak 403.',
      requestBody: {
        required: true,
        content: jsonContent('LoginRequest'),
      },
      responses: {
        200: jsonResponse('Login berhasil', 'TokenPairEnvelope'),
        ...pickErrors(400, 401, 403, 429),
      },
    },
  },
  '/api/register': {
    post: {
      tags: ['Auth'],
      summary: 'Registrasi akun KEEPER oleh OWNER',
      description: 'Hanya OWNER yang dapat mengakses endpoint ini (`authLimiter` 30 req/15 menit). Role dikunci ke KEEPER.',
      security: bearerSecurity,
      requestBody: {
        required: true,
        content: jsonContent('RegisterKeeperRequest'),
      },
      responses: {
        201: jsonResponse('Akun KEEPER berhasil dibuat', 'RegisterResponseEnvelope'),
        ...pickErrors(400, 401, 403, 409, 429),
      },
    },
  },
  '/api/refresh': {
    post: {
      tags: ['Auth'],
      summary: 'Rotasi refresh token untuk token akses baru',
      description: 'Refresh token lama dicabut dan diganti pasangan token baru (`authLimiter` 30 req/15 menit).',
      requestBody: {
        required: true,
        content: jsonContent('RefreshTokenRequest'),
      },
      responses: {
        200: jsonResponse('Token berhasil diperbarui', 'TokenPairEnvelope'),
        ...pickErrors(400, 401, 403, 429),
      },
    },
  },
  '/api/logout': {
    post: {
      tags: ['Auth'],
      summary: 'Logout dan cabut refresh token aktif',
      security: bearerSecurity,
      requestBody: {
        required: true,
        content: jsonContent('RefreshTokenRequest'),
      },
      responses: {
        204: { description: 'Logout berhasil tanpa body' },
        ...pickErrors(400, 401, 403),
      },
    },
  },
  '/api/me': {
    get: {
      tags: ['Auth'],
      summary: 'Ambil profil pengguna yang sedang login',
      security: bearerSecurity,
      responses: {
        200: jsonResponse('Profil pengguna aktif', 'UserProfileEnvelope'),
        ...pickErrors(401, 403, 404),
      },
    },
  },
} as const;
