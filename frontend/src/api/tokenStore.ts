// Kunci sessionStorage untuk menyimpan refresh token selama tab browser aktif.
const REFRESH_TOKEN_STORAGE_KEY = 'warung_sembako_refresh_token';

// Access token hanya disimpan di memory aplikasi agar tidak menetap di storage browser.
let inMemoryAccessToken: string | null = null;

// Membaca access token dari memory aplikasi.
export function getAccessToken(): string | null {
  return inMemoryAccessToken;
}

// Menyimpan atau menghapus access token di memory aplikasi.
export function setAccessToken(token: string | null): void {
  inMemoryAccessToken = token && token.trim().length > 0 ? token : null;
}

// Membaca refresh token dari sessionStorage; tetap memiliki risiko XSS karena dapat diakses JS.
export function getRefreshToken(): string | null {
  if (typeof window === 'undefined') {
    return null;
  }

  try {
    const token = window.sessionStorage.getItem(REFRESH_TOKEN_STORAGE_KEY);
    return token && token.trim().length > 0 ? token : null;
  } catch {
    return null;
  }
}

// Menyimpan atau menghapus refresh token pada sessionStorage sesuai kontrak JSON body backend.
export function setRefreshToken(token: string | null): void {
  if (typeof window === 'undefined') {
    return;
  }

  try {
    if (token && token.trim().length > 0) {
      window.sessionStorage.setItem(REFRESH_TOKEN_STORAGE_KEY, token);
    } else {
      window.sessionStorage.removeItem(REFRESH_TOKEN_STORAGE_KEY);
    }
  } catch {
    // Mengabaikan kegagalan akses storage pada mode browser yang membatasi sessionStorage.
  }
}

// Menyimpan pasangan access token dan refresh token secara bersamaan setelah login atau rotasi.
export function setTokens(accessToken: string, refreshToken: string): void {
  setAccessToken(accessToken);
  setRefreshToken(refreshToken);
}

// Membersihkan seluruh token lokal saat logout atau ketika sesi tidak lagi valid.
export function clearTokens(): void {
  inMemoryAccessToken = null;
  setRefreshToken(null);
}
