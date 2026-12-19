import { apiClient, normalizeApiError } from '../api/client';
import type {
  CreateKeeperInput,
  GetKeepersParams,
  KeeperItem,
  KeeperListMeta,
  KeeperListResult,
  UpdateKeeperInput,
} from '../types/keeper';

interface KeeperDto {
  id: number;
  nama: string;
  email: string;
  peran: string;
  aktif: boolean;
  dibuat_pada: string;
  diperbarui_pada: string;
}

interface KeeperMetadataDto {
  halaman: number;
  limit: number;
  total_data: number;
  total_halaman: number;
}

interface GetKeepersResponseDto {
  pengguna: KeeperDto[];
  metadata: KeeperMetadataDto;
}

interface SingleKeeperResponseDto {
  pengguna: KeeperDto;
}

function mapKeeperDto(dto: KeeperDto): KeeperItem {
  return {
    id: dto.id,
    nama: dto.nama,
    email: dto.email,
    peran: dto.peran,
    aktif: dto.aktif,
    dibuat_pada: dto.dibuat_pada,
    diperbarui_pada: dto.diperbarui_pada,
  };
}

function mapKeeperMeta(dto: KeeperMetadataDto): KeeperListMeta {
  return {
    page: dto.halaman,
    limit: dto.limit,
    totalData: dto.total_data,
    totalPages: dto.total_halaman,
  };
}

// Mengambil daftar akun penjaga (KEEPER) dari GET /api/users (khusus OWNER).
export async function getKeepers(params?: GetKeepersParams): Promise<KeeperListResult> {
  try {
    const response = await apiClient.get<GetKeepersResponseDto>('/users', {
      params: {
        ...(params?.q ? { q: params.q } : {}),
        ...(params?.aktif ? { aktif: params.aktif } : {}),
        ...(params?.halaman !== undefined ? { halaman: String(params.halaman) } : {}),
        ...(params?.limit !== undefined ? { limit: String(params.limit) } : {}),
      },
    });

    return {
      items: response.data.pengguna.map(mapKeeperDto),
      meta: mapKeeperMeta(response.data.metadata),
    };
  } catch (error) {
    throw normalizeApiError(error);
  }
}

// Membuat akun penjaga baru melalui POST /api/users (khusus OWNER).
export async function createKeeper(input: CreateKeeperInput): Promise<KeeperItem> {
  try {
    const response = await apiClient.post<SingleKeeperResponseDto>('/users', {
      nama: input.nama.trim(),
      email: input.email.trim().toLowerCase(),
      password: input.password,
    });

    return mapKeeperDto(response.data.pengguna);
  } catch (error) {
    throw normalizeApiError(error);
  }
}

// Memperbarui data atau status aktif akun penjaga melalui PATCH /api/users/:id (khusus OWNER).
export async function updateKeeper(id: number, input: UpdateKeeperInput): Promise<KeeperItem> {
  try {
    const payload: UpdateKeeperInput = {
      ...(input.nama !== undefined ? { nama: input.nama.trim() } : {}),
      ...(input.email !== undefined ? { email: input.email.trim().toLowerCase() } : {}),
      ...(input.password !== undefined ? { password: input.password } : {}),
      ...(input.aktif !== undefined ? { aktif: input.aktif } : {}),
    };

    const response = await apiClient.patch<SingleKeeperResponseDto>(`/users/${id}`, payload);
    return mapKeeperDto(response.data.pengguna);
  } catch (error) {
    throw normalizeApiError(error);
  }
}

// Menonaktifkan akun penjaga dan mencabut sesi aktifnya melalui DELETE /api/users/:id (khusus OWNER).
export async function deactivateKeeper(id: number): Promise<void> {
  try {
    await apiClient.delete(`/users/${id}`);
  } catch (error) {
    throw normalizeApiError(error);
  }
}
