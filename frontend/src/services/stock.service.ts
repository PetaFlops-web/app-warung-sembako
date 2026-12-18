import { apiClient, normalizeApiError } from '../api/client';
import type { UserRole } from '../types/auth';
import type { StockStatus } from '../types/product';
import type {
  CreateStockAdjustmentInput,
  CreateStockMovementInput,
  GetStockMovementsParams,
  StockMovementListMeta,
  StockMovementListResult,
  StockMovementRecord,
  StockMovementType,
  StockSummary,
} from '../types/stock';

// Bentuk DTO pergerakan stok yang dikembalikan oleh backend.
interface StockMovementDto {
  id: string;
  produk: {
    id: string;
    nama: string;
    satuan: string;
  };
  jenis_pergerakan: 'AWAL' | 'MASUK' | 'KELUAR' | 'PENYESUAIAN';
  tipe: StockMovementType;
  jumlah: number;
  jumlah_sebelum: number;
  jumlah_sesudah: number;
  status_stok_setelah: StockStatus | null;
  catatan: string | null;
  dibuat_oleh: {
    id: number;
    nama_pengguna: string;
    peran: UserRole;
  };
  dibuat_pada: string;
}

// Bentuk DTO metadata pagination dari GET /api/stock-movements.
interface StockMovementMetadataDto {
  halaman: number;
  batas?: number;
  batasan?: number;
  limit?: number;
  total_data: number;
  total_halaman: number;
}

// Bentuk respons GET /api/stock-movements.
interface GetStockMovementsResponseDto {
  pergerakan_stok: StockMovementDto[];
  metadata: StockMovementMetadataDto;
}

// Bentuk respons POST /api/stock-movements dan POST /api/stock-adjustments.
interface StockMovementSingleResponseDto {
  pergerakan_stok: StockMovementDto;
}

// Memetakan DTO pergerakan stok backend ke domain StockMovementRecord frontend.
function mapStockMovementDto(dto: StockMovementDto): StockMovementRecord {
  return {
    id: dto.id,
    produk: {
      id: dto.produk.id,
      nama: dto.produk.nama,
      satuan: dto.produk.satuan,
    },
    jenis_pergerakan: dto.jenis_pergerakan,
    tipe: dto.tipe,
    jumlah: dto.jumlah,
    jumlah_sebelum: dto.jumlah_sebelum,
    jumlah_sesudah: dto.jumlah_sesudah,
    status_stok_setelah: dto.status_stok_setelah,
    catatan: dto.catatan,
    dibuat_oleh: {
      id: dto.dibuat_oleh.id,
      nama_pengguna: dto.dibuat_oleh.nama_pengguna,
      peran: dto.dibuat_oleh.peran,
    },
    dibuat_pada: dto.dibuat_pada,
  };
}

// Memetakan metadata pagination backend ke domain StockMovementListMeta frontend.
function mapMetadataDto(dto: StockMovementMetadataDto): StockMovementListMeta {
  return {
    page: dto.halaman,
    limit: dto.limit ?? dto.batasan ?? dto.batas ?? 20,
    totalData: dto.total_data,
    totalPages: dto.total_halaman,
  };
}

// Mengambil riwayat pergerakan stok dari GET /api/stock-movements sesuai filter dan pagination.
export async function getStockMovements(
  params?: GetStockMovementsParams,
): Promise<StockMovementListResult> {
  try {
    const response = await apiClient.get<GetStockMovementsResponseDto>('/stock-movements', {
      params: {
        ...(params?.id_produk ? { id_produk: params.id_produk } : {}),
        ...(params?.jenis_pergerakan ? { jenis_pergerakan: params.jenis_pergerakan } : {}),
        ...(params?.dibuat_oleh !== undefined ? { dibuat_oleh: params.dibuat_oleh } : {}),
        ...(params?.from ? { from: params.from } : {}),
        ...(params?.to ? { to: params.to } : {}),
        ...(params?.halaman !== undefined ? { halaman: params.halaman } : {}),
        ...(params?.limit !== undefined ? { limit: params.limit } : {}),
      },
    });

    return {
      items: response.data.pergerakan_stok.map(mapStockMovementDto),
      meta: mapMetadataDto(response.data.metadata),
    };
  } catch (error) {
    throw normalizeApiError(error);
  }
}

// Mencatat pergerakan barang masuk (IN) atau keluar (OUT) melalui POST /api/stock-movements.
export async function createStockMovement(
  input: CreateStockMovementInput,
): Promise<StockMovementRecord> {
  try {
    const response = await apiClient.post<StockMovementSingleResponseDto>('/stock-movements', {
      id_produk: input.id_produk,
      jenis_pergerakan: input.jenis_pergerakan,
      jumlah: input.jumlah,
      ...(input.catatan ? { catatan: input.catatan } : {}),
    });

    return mapStockMovementDto(response.data.pergerakan_stok);
  } catch (error) {
    throw normalizeApiError(error);
  }
}

// Bentuk respons GET /api/stock/summary.
interface StockSummaryResponseDto {
  ringkasan_stok: StockSummary;
}

// Mengambil ringkasan kondisi stok warung dari GET /api/stock/summary.
export async function getStockSummary(): Promise<StockSummary> {
  try {
    const response = await apiClient.get<StockSummaryResponseDto>('/stock/summary');
    const summary = response.data.ringkasan_stok;

    return {
      total_produk: summary.total_produk,
      jumlah_normal: summary.jumlah_normal,
      jumlah_stok_rendah: summary.jumlah_stok_rendah,
      jumlah_stok_habis: summary.jumlah_stok_habis,
      waktu_dibuat: summary.waktu_dibuat,
    };
  } catch (error) {
    throw normalizeApiError(error);
  }
}
// Mencatat penyesuaian stok akhir melalui POST /api/stock-adjustments (khusus peran OWNER).
export async function createStockAdjustment(
  input: CreateStockAdjustmentInput,
): Promise<StockMovementRecord> {
  try {
    const response = await apiClient.post<StockMovementSingleResponseDto>('/stock-adjustments', {
      id_produk: input.id_produk,
      jumlah_baru: input.jumlah_baru,
      alasan: input.alasan,
    });

    return mapStockMovementDto(response.data.pergerakan_stok);
  } catch (error) {
    throw normalizeApiError(error);
  }
}
