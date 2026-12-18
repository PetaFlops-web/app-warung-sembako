import { apiClient, normalizeApiError } from '../api/client';
import type { AuthUser, TokenPair, UserRole } from '../types/auth';

// DTO respons login dan refresh token dari backend.
interface BackendTokenEnvelopeDto {
  pengguna: {
    token_akses: string;
    token_penyegaran: string;
  };
}

// DTO respons profil pengguna dari endpoint GET /api/me.
interface BackendUserProfileEnvelopeDto {
  pengguna: {
    id: number;
    nama: string;
    nama_pengguna: string;
    email: string;
    peran: string;
  };
}

// Memastikan peran dari server hanya OWNER atau KEEPER sebelum memberi akses.
function parseUserRole(rawRole: string): UserRole {
  if (rawRole === 'OWNER' || rawRole === 'KEEPER') {
    return rawRole;
  }

  throw {
    kind: 'authorization',
    message: 'Peran akun tidak dikenali oleh sistem. Hubungi pemilik warung.',
  };
}

// Memetakan DTO pasangan token backend ke domain TokenPair frontend.
function mapTokenPair(dto: BackendTokenEnvelopeDto): TokenPair {
  const tokenAkses = dto?.pengguna?.token_akses;
  const tokenPenyegaran = dto?.pengguna?.token_penyegaran;

  if (!tokenAkses || !tokenPenyegaran) {
    throw {
      kind: 'server',
      message: 'Respons autentikasi dari server tidak lengkap.',
    };
  }

  return {
    accessToken: tokenAkses,
    refreshToken: tokenPenyegaran,
  };
}

// Memetakan DTO profil pengguna backend ke domain AuthUser frontend.
function mapUserProfile(dto: BackendUserProfileEnvelopeDto): AuthUser {
  const pengguna = dto?.pengguna;

  if (!pengguna || typeof pengguna.id !== 'number') {
    throw {
      kind: 'server',
      message: 'Data profil pengguna dari server tidak valid.',
    };
  }

  return {
    id: pengguna.id,
    name: pengguna.nama,
    username: pengguna.nama_pengguna,
    email: pengguna.email,
    role: parseUserRole(pengguna.peran),
  };
}

// Mengirim kredensial email dan kata sandi ke POST /api/login.
export async function login(email: string, password: string): Promise<TokenPair> {
  try {
    const response = await apiClient.post<BackendTokenEnvelopeDto>('/login', {
      email,
      password,
    });
    return mapTokenPair(response.data);
  } catch (error) {
    throw normalizeApiError(error);
  }
}

// Mengambil profil pengguna aktif dari GET /api/me.
export async function getMe(): Promise<AuthUser> {
  try {
    const response = await apiClient.get<BackendUserProfileEnvelopeDto>('/me');
    return mapUserProfile(response.data);
  } catch (error) {
    throw normalizeApiError(error);
  }
}

// Memperbarui pasangan token melalui POST /api/refresh dengan token_penyegaran di body.
export async function refreshToken(tokenPenyegaran: string): Promise<TokenPair> {
  try {
    const response = await apiClient.post<BackendTokenEnvelopeDto>('/refresh', {
      token_penyegaran: tokenPenyegaran,
    });
    return mapTokenPair(response.data);
  } catch (error) {
    throw normalizeApiError(error);
  }
}

// Mencabut sesi aktif melalui POST /api/logout sesuai kontrak access token + refresh token.
export async function logout(tokenPenyegaran: string): Promise<void> {
  try {
    await apiClient.post('/logout', {
      token_penyegaran: tokenPenyegaran,
    });
  } catch (error) {
    throw normalizeApiError(error);
  }
}
