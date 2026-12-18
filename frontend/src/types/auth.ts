// Peran pengguna yang didukung oleh aplikasi.
export type UserRole = 'OWNER' | 'KEEPER';

// Profil pengguna terautentikasi pada domain frontend.
export interface AuthUser {
  id: number;
  name: string;
  username: string;
  email: string;
  role: UserRole;
}

// Pasangan token autentikasi pada domain frontend.
export interface TokenPair {
  accessToken: string;
  refreshToken: string;
}

// Kategori error API untuk membedakan kegagalan jaringan, kredensial, dan server.
export type ApiErrorKind =
  | 'validation'
  | 'authentication'
  | 'authorization'
  | 'network'
  | 'server'
  | 'unknown';

// Bentuk error terstandarisasi untuk lapisan service, store, dan UI.
export interface AppApiError {
  kind: ApiErrorKind;
  message: string;
  statusCode?: number;
  fieldErrors?: Record<string, string>;
}
