import { apiClient, normalizeApiError } from '../api/client';
import type {
  GetRestockListParams,
  RestockListItem,
  RestockListMeta,
  RestockListResult,
  RestockStatusCode,
} from '../types/restock';

// Bentuk DTO item restock yang dikembalikan oleh GET /api/restock-list.
interface RestockItemDto {
  id_produk: string;
  nama: string;
  kategori: {
    id: string;
    nama: string;
  };
  satuan: string;
  pemasok?: string | null;
  harga_beli?: number;
  jumlah_stok: number;
  stok_minimum: number;
  selisih_ke_stok_minimum: number;
  status_stok: 'HABIS' | 'MENIPIS';
  status_stok_kode: RestockStatusCode;
}

// Bentuk DTO metadata pagination dari GET /api/restock-list.
interface RestockMetadataDto {
  halaman: number;
  batas?: number;
  batasan?: number;
  limit?: number;
  total_data: number;
  total_halaman: number;
}

// Bentuk respons GET /api/restock-list.
interface GetRestockListResponseDto {
  daftar_pengisian_ulang_stok: RestockItemDto[];
  metadata: RestockMetadataDto;
}

// Memetakan DTO item restock backend ke domain RestockListItem frontend.
function mapRestockItemDto(dto: RestockItemDto): RestockListItem {
  return {
    id_produk: dto.id_produk,
    nama: dto.nama,
    kategori: {
      id: dto.kategori.id,
      nama: dto.kategori.nama,
    },
    satuan: dto.satuan,
    ...(dto.pemasok !== undefined ? { pemasok: dto.pemasok } : {}),
    ...(typeof dto.harga_beli === 'number' ? { harga_beli: dto.harga_beli } : {}),
    jumlah_stok: dto.jumlah_stok,
    stok_minimum: dto.stok_minimum,
    selisih_ke_stok_minimum: dto.selisih_ke_stok_minimum,
    status_stok: dto.status_stok,
    status_stok_kode: dto.status_stok_kode,
  };
}

// Memetakan metadata pagination backend ke domain RestockListMeta frontend.
function mapMetadataDto(dto: RestockMetadataDto): RestockListMeta {
  return {
    page: dto.halaman,
    limit: dto.limit ?? dto.batasan ?? dto.batas ?? 20,
    totalData: dto.total_data,
    totalPages: dto.total_halaman,
  };
}

// Mengambil daftar produk yang perlu diisi ulang dari GET /api/restock-list.
export async function getRestockList(
  params?: GetRestockListParams,
): Promise<RestockListResult> {
  try {
    const response = await apiClient.get<GetRestockListResponseDto>('/restock-list', {
      params: {
        ...(params?.id_kategori ? { id_kategori: params.id_kategori } : {}),
        ...(params?.status_stok ? { status_stok: params.status_stok } : {}),
        ...(params?.halaman !== undefined ? { halaman: params.halaman } : {}),
        ...(params?.limit !== undefined ? { limit: params.limit } : {}),
      },
    });

    return {
      items: response.data.daftar_pengisian_ulang_stok.map(mapRestockItemDto),
      meta: mapMetadataDto(response.data.metadata),
    };
  } catch (error) {
    throw normalizeApiError(error);
  }
}
