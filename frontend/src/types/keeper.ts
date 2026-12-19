// Filter status aktif akun penjaga untuk query GET /api/users.
export type KeeperStatusFilter = 'all' | 'true' | 'false';

// Representasi akun penjaga (KEEPER) di frontend.
export interface KeeperItem {
  id: number;
  nama: string;
  email: string;
  peran: string;
  aktif: boolean;
  dibuat_pada: string;
  diperbarui_pada: string;
}

// Metadata pagination dari GET /api/users.
export interface KeeperListMeta {
  page: number;
  limit: number;
  totalData: number;
  totalPages: number;
}

// Hasil daftar akun penjaga yang sudah dipetakan.
export interface KeeperListResult {
  items: KeeperItem[];
  meta: KeeperListMeta;
}

// Parameter query opsional untuk GET /api/users.
export interface GetKeepersParams {
  q?: string;
  aktif?: KeeperStatusFilter;
  halaman?: number;
  limit?: number;
}

// Payload pembuatan akun penjaga baru melalui POST /api/users.
export interface CreateKeeperInput {
  nama: string;
  email: string;
  password: string;
}

// Payload pembaruan akun penjaga melalui PATCH /api/users/:id.
export interface UpdateKeeperInput {
  nama?: string;
  email?: string;
  password?: string;
  aktif?: boolean;
}
