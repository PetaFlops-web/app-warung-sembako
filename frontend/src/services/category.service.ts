import { apiClient, normalizeApiError } from '../api/client';
import type {
  CategoryItem,
  CategoryListMeta,
  CategoryListResult,
  GetCategoriesParams,
} from '../types/category';

// Bentuk DTO kategori yang dikembalikan oleh backend.
interface CategoryDto {
  id: string;
  nama: string;
  dibuat_pada: string;
  diperbarui_pada: string;
}

// Bentuk DTO metadata pagination dari endpoint daftar kategori.
interface CategoryMetaDto {
  halaman: number;
  limit: number;
  total_data: number;
  total_halaman: number;
}

// Bentuk respons GET /api/categories.
interface GetCategoriesResponseDto {
  kategori: CategoryDto[];
  meta: CategoryMetaDto;
}

// Bentuk respons POST /api/categories dan PATCH /api/categories/:id.
interface CategoryMutationResponseDto {
  kategori: CategoryDto;
}

// Payload request untuk membuat atau memperbarui kategori.
interface CategoryPayloadDto {
  nama: string;
}

// Memetakan DTO kategori backend (snake_case) ke domain model frontend (camelCase).
function mapCategoryDtoToItem(dto: CategoryDto): CategoryItem {
  return {
    id: dto.id,
    name: dto.nama,
    createdAt: dto.dibuat_pada,
    updatedAt: dto.diperbarui_pada,
  };
}

// Memetakan DTO metadata pagination backend ke domain model frontend.
function mapMetaDtoToListMeta(dto: CategoryMetaDto): CategoryListMeta {
  return {
    page: dto.halaman,
    limit: dto.limit,
    totalData: dto.total_data,
    totalPages: dto.total_halaman,
  };
}

// Mengambil daftar kategori dari backend dengan parameter pagination opsional.
export async function getCategories(
  params?: GetCategoriesParams,
): Promise<CategoryListResult> {
  try {
    const response = await apiClient.get<GetCategoriesResponseDto>('/categories', {
      params: {
        ...(params?.halaman !== undefined ? { halaman: params.halaman } : {}),
        ...(params?.limit !== undefined ? { limit: params.limit } : {}),
      },
    });

    return {
      items: response.data.kategori.map(mapCategoryDtoToItem),
      meta: mapMetaDtoToListMeta(response.data.meta),
    };
  } catch (error) {
    throw normalizeApiError(error);
  }
}

// Membuat kategori baru di backend (khusus peran OWNER).
export async function createCategory(nama: string): Promise<CategoryItem> {
  try {
    const payload: CategoryPayloadDto = { nama };
    const response = await apiClient.post<CategoryMutationResponseDto>('/categories', payload);
    return mapCategoryDtoToItem(response.data.kategori);
  } catch (error) {
    throw normalizeApiError(error);
  }
}

// Memperbarui nama kategori berdasarkan ID di backend (khusus peran OWNER).
export async function updateCategory(id: string, nama: string): Promise<CategoryItem> {
  try {
    const payload: CategoryPayloadDto = { nama };
    const response = await apiClient.patch<CategoryMutationResponseDto>(`/categories/${id}`, payload);
    return mapCategoryDtoToItem(response.data.kategori);
  } catch (error) {
    throw normalizeApiError(error);
  }
}

// Menghapus kategori secara permanen berdasarkan ID (HTTP 204 tanpa body).
export async function deleteCategory(id: string): Promise<void> {
  try {
    await apiClient.delete(`/categories/${id}`);
  } catch (error) {
    throw normalizeApiError(error);
  }
}
