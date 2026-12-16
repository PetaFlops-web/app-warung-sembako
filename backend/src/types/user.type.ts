export interface KeeperUserRow {
  id: number;
  name: string;
  email: string;
  role: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface KeeperUserResponse {
  id: number;
  nama: string;
  email: string;
  peran: string;
  aktif: boolean;
  dibuat_pada: string;
  diperbarui_pada: string;
}

export interface ListUsersQuery {
  q?: string | undefined;
  aktif?: string | undefined;
  halaman?: string | undefined;
  limit?: string | undefined;
}

export interface KeeperWhere {
  role: 'KEEPER';
  isActive?: boolean;
  OR?: Array<
    | { name: { contains: string; mode: 'insensitive' } }
    | { email: { contains: string; mode: 'insensitive' } }
  >;
}
