import axios, {
  AxiosError,
  type InternalAxiosRequestConfig,
} from 'axios';
import type { AppApiError } from '../types/auth';
import {
  clearTokens,
  getAccessToken,
  getRefreshToken,
  setTokens,
} from './tokenStore';

// Menambahkan penanda internal pada konfigurasi request Axios untuk mencegah retry berulang.
interface RetryableRequestConfig extends InternalAxiosRequestConfig {
  _retry?: boolean;
}

// Bentuk respons error standar yang dikembalikan oleh middleware backend.
interface BackendErrorPayload {
  status?: string;
  kode?: string;
  kesalahan?: Array<Record<string, unknown>>;
}

// Bentuk respons refresh token dari endpoint POST /api/refresh.
interface RefreshResponsePayload {
  pengguna?: {
    token_akses?: string;
    token_penyegaran?: string;
  };
}

// Menentukan base URL API dari environment variable tanpa menduplikasi prefix /api.
function resolveApiBaseUrl(): string {
  const rawUrl = (
    import.meta.env.VITE_API_BASE_URL ||
    import.meta.env.VITE_API_URL ||
    ''
  )
    .trim()
    .replace(/\/+$/, '');

  // Menggunakan path relatif /api jika env tidak diisi agar tidak meng-hardcode localhost.
  if (!rawUrl) {
    return '/api';
  }

  return rawUrl.endsWith('/api') ? rawUrl : `${rawUrl}/api`;
}

const API_BASE_URL = resolveApiBaseUrl();

// Instance Axios tunggal untuk seluruh komunikasi HTTP frontend ke backend.
export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 15000,
});

// Menyimpan promise refresh aktif agar beberapa 401 bersamaan hanya memicu satu request refresh.
let refreshPromise: Promise<string | null> | null = null;

// Callback opsional untuk menyinkronkan state store saat sesi berakhir di interceptor.
let sessionExpiredHandler: (() => void) | null = null;

// Mendaftarkan handler ketika refresh token gagal dan sesi harus dibersihkan.
export function registerSessionExpiredHandler(handler: () => void): void {
  sessionExpiredHandler = handler;
}

// Mengecek apakah request menuju endpoint auth yang tidak boleh memicu auto-refresh 401.
function isAuthExcludedEndpoint(url?: string): boolean {
  if (!url) {
    return false;
  }

  return url.includes('/login') || url.includes('/refresh');
}

// Menjalankan refresh token tunggal menggunakan Axios terpisah agar tidak memicu interceptor 401.
async function refreshAccessTokenSingleFlight(): Promise<string | null> {
  if (refreshPromise) {
    return refreshPromise;
  }

  const currentRefreshToken = getRefreshToken();
  if (!currentRefreshToken) {
    return null;
  }

  refreshPromise = (async () => {
    try {
      const response = await axios.post<RefreshResponsePayload>(
        `${API_BASE_URL}/refresh`,
        { token_penyegaran: currentRefreshToken },
        {
          headers: { 'Content-Type': 'application/json' },
          timeout: 15000,
        },
      );

      const nextAccessToken = response.data?.pengguna?.token_akses;
      const nextRefreshToken = response.data?.pengguna?.token_penyegaran;

      if (!nextAccessToken || !nextRefreshToken) {
        clearTokens();
        sessionExpiredHandler?.();
        return null;
      }

      // Menyimpan pasangan token terbaru hasil rotasi sebelum request yang tertunda diulang.
      setTokens(nextAccessToken, nextRefreshToken);
      return nextAccessToken;
    } catch {
      clearTokens();
      sessionExpiredHandler?.();
      return null;
    } finally {
      refreshPromise = null;
    }
  })();

  return refreshPromise;
}

// Memasang Bearer access token pada setiap request keluar jika tersedia di memory.
apiClient.interceptors.request.use(
  (config) => {
    const token = getAccessToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error),
);

// Menangani 401 dengan single-flight refresh token dan maksimal satu kali retry.
apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as RetryableRequestConfig | undefined;

    if (
      !originalRequest ||
      error.response?.status !== 401 ||
      originalRequest._retry ||
      isAuthExcludedEndpoint(originalRequest.url)
    ) {
      return Promise.reject(error);
    }

    originalRequest._retry = true;

    const newAccessToken = await refreshAccessTokenSingleFlight();
    if (!newAccessToken) {
      return Promise.reject(error);
    }

    originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;

    // Memperbarui body token_penyegaran jika request yang diulang adalah /logout pascarotasi.
    if (originalRequest.url?.includes('/logout')) {
      const rotatedRefreshToken = getRefreshToken();
      if (rotatedRefreshToken) {
        originalRequest.data = { token_penyegaran: rotatedRefreshToken };
      }
    }

    return apiClient(originalRequest);
  },
);

// Mengekstrak pesan dan field error dari format kesalahan backend.
function extractBackendErrors(payload?: BackendErrorPayload): {
  message: string | null;
  fieldErrors: Record<string, string>;
} {
  const fieldErrors: Record<string, string> = {};
  const messages: string[] = [];

  if (Array.isArray(payload?.kesalahan)) {
    for (const item of payload.kesalahan) {
      if (!item || typeof item !== 'object') {
        continue;
      }

      for (const [key, value] of Object.entries(item)) {
        const text = typeof value === 'string' ? value.trim() : String(value);
        if (!text) {
          continue;
        }

        if (key === 'message') {
          messages.push(text);
        } else {
          fieldErrors[key] = text;
          messages.push(text);
        }
      }
    }
  }

  return {
    message: messages.length > 0 ? messages[0] : null,
    fieldErrors,
  };
}

// Mengubah error Axios/jaringan menjadi AppApiError yang konsisten untuk UI.
export function normalizeApiError(error: unknown): AppApiError {
  if (
    typeof error === 'object' &&
    error !== null &&
    'kind' in error &&
    'message' in error
  ) {
    return error as AppApiError;
  }

  if (axios.isAxiosError(error)) {
    // Jika tidak ada response dari server, perlakukan sebagai network error, bukan session expired.
    if (!error.response) {
      return {
        kind: 'network',
        message:
          'Tidak dapat terhubung ke server. Periksa koneksi jaringan atau status server.',
      };
    }

    const statusCode = error.response.status;
    const payload = error.response.data as BackendErrorPayload | undefined;
    const { message, fieldErrors } = extractBackendErrors(payload);

    if (statusCode === 400) {
      return {
        kind: 'validation',
        statusCode,
        message: message ?? 'Data yang dikirim tidak valid.',
        fieldErrors: Object.keys(fieldErrors).length > 0 ? fieldErrors : undefined,
      };
    }

    if (statusCode === 401) {
      return {
        kind: 'authentication',
        statusCode,
        message: message ?? 'Email atau kata sandi tidak valid.',
      };
    }

    if (statusCode === 403) {
      return {
        kind: 'authorization',
        statusCode,
        message: message ?? 'Anda tidak memiliki hak akses untuk tindakan ini.',
      };
    }

    if (statusCode >= 500) {
      return {
        kind: 'server',
        statusCode,
        message: 'Terjadi kesalahan pada server. Silakan coba beberapa saat lagi.',
      };
    }

    return {
      kind: 'unknown',
      statusCode,
      message: message ?? 'Permintaan gagal diproses.',
    };
  }

  return {
    kind: 'unknown',
    message: 'Terjadi kesalahan yang tidak terduga.',
  };
}
