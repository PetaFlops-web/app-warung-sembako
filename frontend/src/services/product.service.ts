import { apiClient, normalizeApiError } from '../api/client';
import type {
  CreateProductInput,
  GetProductsParams,
  InventoryType,
  ProductItem,
  ProductListMeta,
  ProductListResult,
  StockStatus,
  UpdateProductInput,
} from '../types/product';

// Bentuk DTO produk yang dikembalikan oleh backend.
interface ProductDto {
  id: string;
  nama: string;
  kategori: {
    id: string;
    nama: string;
  };
  satuan: string;
  pemasok?: string | null;
  harga_beli?: number;
  harga_jual: number;
  jumlah_stok: number;
  stok_minimum: number;
  status_stok: StockStatus | null;
  status_stok_label: string | null;
  jenis_persediaan: InventoryType;
  gambar_id: string | null;
  gambar_url: string | null;
  aktif: boolean;
  dibuat_pada: string;
  diperbarui_pada: string;
}

// Bentuk DTO metadata pagination dari GET /api/products.
interface ProductMetadataDto {
  halaman: number;
  limit: number;
  total_data: number;
  total_halaman: number;
}

// Bentuk respons daftar produk dari GET /api/products.
interface GetProductsResponseDto {
  produk: ProductDto[];
  metadata: ProductMetadataDto;
}

// Bentuk respons tunggal produk dari GET /api/products/:id, POST, dan PATCH.
interface ProductSingleResponseDto {
  produk: ProductDto;
}

// Memetakan DTO produk backend ke domain model ProductItem frontend.
function mapProductDtoToItem(dto: ProductDto): ProductItem {
  return {
    id: dto.id,
    nama: dto.nama,
    kategori: {
      id: dto.kategori.id,
      nama: dto.kategori.nama,
    },
    satuan: dto.satuan,
    ...(dto.pemasok !== undefined ? { pemasok: dto.pemasok } : {}),
    ...(typeof dto.harga_beli === 'number' ? { harga_beli: dto.harga_beli } : {}),
    harga_jual: dto.harga_jual,
    jumlah_stok: dto.jumlah_stok,
    stok_minimum: dto.stok_minimum,
    status_stok: dto.status_stok,
    status_stok_label: dto.status_stok_label,
    jenis_persediaan: dto.jenis_persediaan,
    gambar_id: dto.gambar_id,
    gambar_url: dto.gambar_url,
    aktif: dto.aktif,
    dibuat_pada: dto.dibuat_pada,
    diperbarui_pada: dto.diperbarui_pada,
  };
}

// Memetakan metadata pagination backend ke domain ProductListMeta frontend.
function mapMetadataDtoToListMeta(dto: ProductMetadataDto): ProductListMeta {
  return {
    page: dto.halaman,
    limit: dto.limit,
    totalData: dto.total_data,
    totalPages: dto.total_halaman,
  };
}

// Mengambil daftar produk dari GET /api/products sesuai filter, pencarian, dan pagination.
export async function getProducts(params?: GetProductsParams): Promise<ProductListResult> {
  try {
    const response = await apiClient.get<GetProductsResponseDto>('/products', {
      params: {
        ...(params?.q ? { q: params.q } : {}),
        ...(params?.id_kategori ? { id_kategori: params.id_kategori } : {}),
        ...(params?.status_stok ? { status_stok: params.status_stok } : {}),
        ...(params?.aktif ? { aktif: params.aktif } : {}),
        ...(params?.sort ? { sort: params.sort } : {}),
        ...(params?.halaman !== undefined ? { halaman: params.halaman } : {}),
        ...(params?.limit !== undefined ? { limit: params.limit } : {}),
      },
    });

    return {
      items: response.data.produk.map(mapProductDtoToItem),
      meta: mapMetadataDtoToListMeta(response.data.metadata),
    };
  } catch (error) {
    throw normalizeApiError(error);
  }
}

// Mengambil detail satu produk berdasarkan ID dari GET /api/products/:id.
export async function getProductById(id: string): Promise<ProductItem> {
  try {
    const response = await apiClient.get<ProductSingleResponseDto>(`/products/${id}`);
    return mapProductDtoToItem(response.data.produk);
  } catch (error) {
    throw normalizeApiError(error);
  }
}

// Membuat produk baru beserta upload gambar opsional via multipart/form-data (POST /api/products).
export async function createProduct(input: CreateProductInput): Promise<ProductItem> {
  try {
    const formData = new FormData();
    formData.append('nama', input.nama);
    formData.append('id_kategori', input.id_kategori);
    formData.append('satuan', input.satuan);
    if (input.pemasok && input.pemasok.trim().length > 0) {
      formData.append('pemasok', input.pemasok.trim());
    }
    formData.append('harga_beli', String(input.harga_beli));
    formData.append('harga_jual', String(input.harga_jual));
    formData.append(
      'stok_minimum',
      String(input.jenis_persediaan === 'non-fisik' ? 0 : input.stok_minimum),
    );
    formData.append('jenis_persediaan', input.jenis_persediaan);

    // Stok awal hanya dikirim untuk produk fisik ketika pengguna mengisi nilai > 0.
    if (
      input.jenis_persediaan === 'fisik' &&
      input.jumlah_stok_awal !== undefined &&
      input.jumlah_stok_awal > 0
    ) {
      formData.append('jumlah_stok_awal', String(input.jumlah_stok_awal));
    }

    // Mengirim objek File asli pada field 'gambar' sesuai konfigurasi multer backend.
    if (input.gambarFile) {
      formData.append('gambar', input.gambarFile);
    }

    // Mengosongkan Content-Type agar browser/Axios menetapkan multipart/form-data dengan boundary otomatis.
    const response = await apiClient.post<ProductSingleResponseDto>('/products', formData, {
      headers: {
        'Content-Type': undefined,
      },
    });

    return mapProductDtoToItem(response.data.produk);
  } catch (error) {
    throw normalizeApiError(error);
  }
}

// Memperbarui informasi produk via JSON (PATCH /api/products/:id) tanpa jumlah_stok dan gambar.
export async function updateProduct(id: string, input: UpdateProductInput): Promise<ProductItem> {
  try {
    const payload: UpdateProductInput = {
      ...(input.nama !== undefined ? { nama: input.nama } : {}),
      ...(input.id_kategori !== undefined ? { id_kategori: input.id_kategori } : {}),
      ...(input.satuan !== undefined ? { satuan: input.satuan } : {}),
      ...(input.pemasok !== undefined ? { pemasok: input.pemasok } : {}),
      ...(input.harga_beli !== undefined ? { harga_beli: input.harga_beli } : {}),
      ...(input.harga_jual !== undefined ? { harga_jual: input.harga_jual } : {}),
      ...(input.stok_minimum !== undefined ? { stok_minimum: input.stok_minimum } : {}),
      ...(input.jenis_persediaan !== undefined ? { jenis_persediaan: input.jenis_persediaan } : {}),
      ...(input.aktif !== undefined ? { aktif: input.aktif } : {}),
    };

    const response = await apiClient.patch<ProductSingleResponseDto>(`/products/${id}`, payload);
    return mapProductDtoToItem(response.data.produk);
  } catch (error) {
    throw normalizeApiError(error);
  }
}

// Menonaktifkan produk (soft delete) melalui DELETE /api/products/:id (HTTP 204 tanpa body).
export async function deleteProduct(id: string): Promise<void> {
  try {
    await apiClient.delete(`/products/${id}`);
  } catch (error) {
    throw normalizeApiError(error);
  }
}
