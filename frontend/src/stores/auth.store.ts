import { create } from 'zustand';
import { registerSessionExpiredHandler } from '../api/client';
import {
  clearTokens,
  getRefreshToken,
  setTokens,
} from '../api/tokenStore';
import * as authService from '../services/auth.service';
import type { AuthUser } from '../types/auth';

// Hasil proses logout untuk memberi tahu pemanggil apakah pencabutan token di server berhasil.
export interface LogoutResult {
  revokedOnServer: boolean;
}

// Kontrak state dan action untuk Zustand auth store.
interface AuthState {
  user: AuthUser | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  initialize: () => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<LogoutResult>;
}

// Penjaga agar initialize() hanya berjalan satu kali meski React StrictMode merender ulang.
let initializePromise: Promise<void> | null = null;
let hasInitialized = false;

// Store global tunggal untuk status autentikasi dan profil pengguna aktif.
export const useAuthStore = create<AuthState>()((set) => ({
  user: null,
  isAuthenticated: false,
  isLoading: true,

  // Memulihkan sesi saat halaman dimuat ulang menggunakan refresh token di sessionStorage.
  initialize: async () => {
    if (hasInitialized) {
      return;
    }

    if (initializePromise) {
      return initializePromise;
    }

    initializePromise = (async () => {
      const storedRefreshToken = getRefreshToken();

      // Jika tidak ada refresh token, pengguna langsung dianggap belum login tanpa memanggil API.
      if (!storedRefreshToken) {
        clearTokens();
        set({ user: null, isAuthenticated: false, isLoading: false });
        hasInitialized = true;
        return;
      }

      try {
        const rotatedTokens = await authService.refreshToken(storedRefreshToken);
        setTokens(rotatedTokens.accessToken, rotatedTokens.refreshToken);

        const currentUser = await authService.getMe();
        set({
          user: currentUser,
          isAuthenticated: true,
          isLoading: false,
        });
      } catch {
        clearTokens();
        set({
          user: null,
          isAuthenticated: false,
          isLoading: false,
        });
      } finally {
        hasInitialized = true;
        initializePromise = null;
      }
    })();

    return initializePromise;
  },

  // Melakukan login ke backend, menyimpan token, lalu mengambil profil pengguna dari /api/me.
  login: async (email: string, password: string) => {
    const tokens = await authService.login(email, password);
    setTokens(tokens.accessToken, tokens.refreshToken);

    try {
      const currentUser = await authService.getMe();
      hasInitialized = true;
      set({
        user: currentUser,
        isAuthenticated: true,
        isLoading: false,
      });
    } catch (error) {
      // Membersihkan token jika /api/me gagal atau peran tidak valid agar tidak ada sesi setengah jadi.
      clearTokens();
      set({
        user: null,
        isAuthenticated: false,
        isLoading: false,
      });
      throw error;
    }
  },

  // Mengirim permintaan logout ke backend lalu selalu membersihkan sesi lokal di frontend.
  logout: async () => {
    const currentRefreshToken = getRefreshToken();
    let revokedOnServer = false;

    if (currentRefreshToken) {
      try {
        await authService.logout(currentRefreshToken);
        revokedOnServer = true;
      } catch {
        // Tetap membersihkan sesi lokal meskipun server gagal mencabut token.
        revokedOnServer = false;
      }
    }

    clearTokens();
    set({
      user: null,
      isAuthenticated: false,
      isLoading: false,
    });

    return { revokedOnServer };
  },
}));

// Menjaga state Zustand tetap sinkron jika interceptor gagal memperbarui token.
registerSessionExpiredHandler(() => {
  useAuthStore.setState({
    user: null,
    isAuthenticated: false,
    isLoading: false,
  });
});
