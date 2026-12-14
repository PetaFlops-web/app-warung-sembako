import { ClientError, NotFoundError, ServiceUnavailableError } from '../expectation/index.ts';
import { listCategories } from './category.service.ts';
import {
  analyzeAllStockRisk,
  analyzeProductStockRisk,
  getMlServiceStatus,
} from './ml-clustering.service.ts';
import { getProductById, listProducts } from './product.service.ts';
import { getRestockList, getStockSummary, listStockMovements } from './stock.service.ts';
import type { AiToolDefinition } from '../types/ai.type.ts';
import type { ProductRiskStatus } from '../types/ml.type.ts';
import type { MovementType } from '../types/stock.type.ts';

export const AI_TOOL_DEFINITIONS: AiToolDefinition[] = [
  {
    name: 'search_products',
    description:
      'Mencari daftar produk aktif di database warung berdasarkan kata kunci nama produk.',
    parameters: {
      type: 'object',
      properties: {
        query: {
          type: 'string',
          description: 'Kata kunci nama produk, misalnya "beras", "gula", atau "minyak".',
        },
      },
      required: ['query'],
    },
  },
  {
    name: 'get_product_detail',
    description:
      'Mengambil detail stok saat ini, stok minimum, harga beli, harga jual, pemasok, kategori, jenis persediaan (fisik/non-fisik), dan status stok untuk satu produk berdasarkan id_produk (UUID) atau nama produk.',
    parameters: {
      type: 'object',
      properties: {
        id_produk: {
          type: 'string',
          description: 'UUID produk jika diketahui.',
        },
        nama: {
          type: 'string',
          description: 'Nama produk jika UUID tidak diketahui.',
        },
      },
    },
  },
  {
    name: 'list_products_by_status',
    description:
      'Mengambil daftar produk aktif berdasarkan status stok: LOW (menipis), OUT_OF_STOCK (habis), atau NORMAL.',
    parameters: {
      type: 'object',
      properties: {
        status: {
          type: 'string',
          enum: ['LOW', 'OUT_OF_STOCK', 'NORMAL'],
          description: 'Status stok yang ingin dicari.',
        },
      },
      required: ['status'],
    },
  },
  {
    name: 'get_stock_summary',
    description:
      'Mengambil ringkasan jumlah total produk, jumlah stok normal, stok rendah (menipis), dan stok habis langsung dari database.',
    parameters: {
      type: 'object',
      properties: {},
    },
  },
  {
    name: 'get_restock_list',
    description:
      'Mengambil daftar belanja pengisian ulang (restock) real-time berisi produk yang stoknya habis atau menipis beserta selisih ke stok minimum.',
    parameters: {
      type: 'object',
      properties: {
        status_stok: {
          type: 'string',
          enum: ['LOW', 'OUT_OF_STOCK'],
          description: 'Filter opsional: LOW untuk menipis atau OUT_OF_STOCK untuk habis.',
        },
      },
    },
  },
  {
    name: 'get_recent_movements',
    description:
      'Mengambil riwayat pergerakan stok terbaru (barang masuk IN, keluar OUT, stok awal INITIAL, atau penyesuaian ADJUSTMENT) dari database.',
    parameters: {
      type: 'object',
      properties: {
        id_produk: {
          type: 'string',
          description: 'Filter opsional berdasarkan UUID produk.',
        },
        jenis_pergerakan: {
          type: 'string',
          enum: ['INITIAL', 'IN', 'OUT', 'ADJUSTMENT'],
          description: 'Filter opsional berdasarkan jenis pergerakan stok.',
        },
        limit: {
          type: 'number',
          description: 'Jumlah data terbaru yang diambil (maksimal 20, default 10).',
        },
      },
    },
  },
  {
    name: 'list_categories',
    description: 'Mengambil daftar kategori produk yang terdaftar di database warung.',
    parameters: {
      type: 'object',
      properties: {},
    },
  },
  {
    name: 'get_stock_risk_analysis',
    description:
      'Mengambil hasil analisis klasterisasi risiko stok dari ML Service (Kritis, Waspada, Aman, Tidak Berlaku, Belum Dikonfigurasi) beserta rasio stok minimum dan rekomendasi aksi.',
    parameters: {
      type: 'object',
      properties: {
        risk_category: {
          type: 'string',
          enum: ['Kritis', 'Waspada', 'Aman', 'Tidak Berlaku', 'Belum Dikonfigurasi'],
          description: 'Filter opsional berdasarkan kategori risiko ML.',
        },
      },
    },
  },
  {
    name: 'get_product_risk',
    description:
      'Menganalisis tingkat risiko stok (Kritis/Waspada/Aman) untuk satu produk tertentu menggunakan ML Service.',
    parameters: {
      type: 'object',
      properties: {
        id_produk: {
          type: 'string',
          description: 'UUID produk jika diketahui.',
        },
        nama: {
          type: 'string',
          description: 'Nama produk jika UUID tidak diketahui.',
        },
      },
    },
  },
  {
    name: 'get_ml_model_status',
    description:
      'Mengecek status kesehatan, versi model, pemetaan klaster, dan batasan dari layanan Machine Learning (ml-service).',
    parameters: {
      type: 'object',
      properties: {},
    },
  },
];

function asOptionalString(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

const VALID_MOVEMENT_TYPES = new Set<MovementType>(['INITIAL', 'IN', 'OUT', 'ADJUSTMENT']);

const VALID_RISK_CATEGORIES = new Set<ProductRiskStatus>([
  'Kritis',
  'Waspada',
  'Aman',
  'Tidak Berlaku',
  'Belum Dikonfigurasi',
]);

async function resolveProductIdByNameOrId(
  args: Record<string, unknown>,
  requesterRole: string,
): Promise<string | null> {
  const id = asOptionalString(args['id_produk']);
  if (id) return id;

  const nama = asOptionalString(args['nama']);
  if (!nama) return null;

  const searchResult = await listProducts({ q: nama, limit: '5', aktif: 'true' }, requesterRole);
  return searchResult.items[0]?.id ?? null;
}

async function runMlSafely<T>(fn: () => Promise<T>): Promise<T | { tersedia: false; pesan: string }> {
  try {
    return await fn();
  } catch (error) {
    if (error instanceof ServiceUnavailableError) {
      return {
        tersedia: false,
        pesan: 'ML Service sedang offline atau tidak tersedia saat ini. Gunakan data stok database sebagai acuan sementara.',
      };
    }
    throw error;
  }
}

export async function executeAiTool(
  name: string,
  args: Record<string, unknown>,
  requesterRole: string,
): Promise<unknown> {
  try {
    switch (name) {
      case 'search_products': {
        const query = asOptionalString(args['query']);
        if (!query) {
          return { ditemukan: false, pesan: 'Kata kunci query produk wajib diisi.' };
        }
        const res = await listProducts({ q: query, limit: '20', aktif: 'true' }, requesterRole);
        return {
          total_ditemukan: res.metadata.total_data,
          produk: res.items,
        };
      }

      case 'get_product_detail': {
        const id = asOptionalString(args['id_produk']);
        if (id) {
          const produk = await getProductById(id, requesterRole);
          return { ditemukan: true, produk };
        }
        const nama = asOptionalString(args['nama']);
        if (!nama) {
          return { ditemukan: false, pesan: 'Berikan id_produk atau nama produk.' };
        }
        const res = await listProducts({ q: nama, limit: '5', aktif: 'true' }, requesterRole);
        if (res.items.length === 0) {
          return { ditemukan: false, pesan: `Produk dengan kata kunci "${nama}" tidak ditemukan.` };
        }
        return {
          ditemukan: true,
          produk: res.items.length === 1 ? res.items[0] : res.items,
        };
      }

      case 'list_products_by_status': {
        const status = asOptionalString(args['status']);
        if (status !== 'LOW' && status !== 'OUT_OF_STOCK' && status !== 'NORMAL') {
          return { valid: false, pesan: 'Status harus LOW, OUT_OF_STOCK, atau NORMAL.' };
        }
        const res = await listProducts(
          { status_stok: status, limit: '50', aktif: 'true' },
          requesterRole,
        );
        return {
          status_stok: status,
          total_data: res.metadata.total_data,
          produk: res.items,
        };
      }

      case 'get_stock_summary':
        return await getStockSummary();

      case 'get_restock_list': {
        const statusStok = asOptionalString(args['status_stok']);
        return await getRestockList({
          ...(statusStok === 'LOW' || statusStok === 'OUT_OF_STOCK'
            ? { status_stok: statusStok }
            : {}),
          limit: '50',
        });
      }

      case 'get_recent_movements': {
        const idProduk = asOptionalString(args['id_produk']);
        const jenisRaw = asOptionalString(args['jenis_pergerakan']);
        const jenis =
          jenisRaw && VALID_MOVEMENT_TYPES.has(jenisRaw as MovementType)
            ? (jenisRaw as MovementType)
            : undefined;
        const rawLimit = Number(args['limit']);
        const limit =
          Number.isFinite(rawLimit) && rawLimit >= 1 ? Math.min(20, Math.trunc(rawLimit)) : 10;

        return await listStockMovements({
          ...(idProduk ? { id_produk: idProduk } : {}),
          ...(jenis ? { jenis_pergerakan: jenis } : {}),
          limit: String(limit),
        });
      }

      case 'list_categories': {
        const res = await listCategories('1', '50');
        return {
          total_kategori: res.metadata.total_data,
          kategori: res.items,
        };
      }

      case 'get_stock_risk_analysis': {
        const risk = asOptionalString(args['risk_category']);
        const validRisk =
          risk && VALID_RISK_CATEGORIES.has(risk as ProductRiskStatus)
            ? (risk as ProductRiskStatus)
            : undefined;
        return await runMlSafely(() =>
          analyzeAllStockRisk(validRisk ? { risk_category: validRisk } : {}),
        );
      }

      case 'get_product_risk': {
        const productId = await resolveProductIdByNameOrId(args, requesterRole);
        if (!productId) {
          return { ditemukan: false, pesan: 'Produk tidak ditemukan untuk dianalisis.' };
        }
        return await runMlSafely(() => analyzeProductStockRisk(productId));
      }

      case 'get_ml_model_status':
        return await runMlSafely(() => getMlServiceStatus());

      default:
        return { error: `Tool "${name}" tidak dikenal.` };
    }
  } catch (error) {
    if (error instanceof NotFoundError || error instanceof ClientError) {
      return { ditemukan: false, pesan: error.message };
    }
    throw error;
  }
}
