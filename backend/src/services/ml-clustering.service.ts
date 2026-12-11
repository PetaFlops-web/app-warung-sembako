import { mlClient } from '../clients/ml.client.ts';
import { NotFoundError } from '../expectation/index.ts';
import { productRepository } from '../repositories/product.repository.ts';
import { toNumber } from '../utils/helpers/product-mapper.ts';
import { getStockStatus, toApiInventoryType } from '../utils/helpers/stock-status.ts';
import type { ProductRow } from '../types/product.type.ts';
import type {
  MlClusteringInput,
  MlPredictionResult,
  ProductRiskStatus,
  ProductStockRiskItem,
  SingleProductRiskResponse,
  StockRiskAnalysisResponse,
  StockRiskListQuery,
  StockRiskSummary,
} from '../types/ml.type.ts';

const ML_BATCH_LIMIT = 1000;

const RISK_SORT_PRIORITY: Record<ProductRiskStatus, number> = {
  Kritis: 1,
  Waspada: 2,
  'Belum Dikonfigurasi': 3,
  Aman: 4,
  'Tidak Berlaku': 5,
};

function toMlInput(row: ProductRow): MlClusteringInput {
  return {
    product_id: row.id,
    jumlah_stok: toNumber(row.stock),
    batas_minimum: toNumber(row.minStock),
    jenis_pengelolaan: toApiInventoryType(row.inventoryType),
  };
}

function buildRiskItem(
  row: ProductRow,
  prediction: MlPredictionResult | null,
): ProductStockRiskItem {
  const stock = toNumber(row.stock);
  const minStock = toNumber(row.minStock);
  const statusStok = getStockStatus(stock, minStock, row.inventoryType);
  const jenisPersediaan = toApiInventoryType(row.inventoryType);

  if (!prediction) {
    return {
      id_produk: row.id,
      nama: row.name,
      kategori: { id: row.category.id, nama: row.category.name },
      satuan: row.unit,
      harga_jual: row.price,
      jumlah_stok: stock,
      stok_minimum: minStock,
      status_stok: statusStok,
      jenis_persediaan: jenisPersediaan,
      cluster_id: null,
      risk_category: 'Belum Dikonfigurasi',
      recommendation:
        'Atur stok minimum (> 0) pada produk fisik ini agar model ML dapat menganalisis rasio risiko stok.',
      features: null,
      distance_to_centroid: null,
      outside_training_range: null,
    };
  }

  return {
    id_produk: row.id,
    nama: row.name,
    kategori: { id: row.category.id, nama: row.category.name },
    satuan: row.unit,
    harga_jual: row.price,
    jumlah_stok: stock,
    stok_minimum: minStock,
    status_stok: statusStok,
    jenis_persediaan: jenisPersediaan,
    cluster_id: prediction.cluster_id,
    risk_category: prediction.risk_category,
    recommendation: prediction.recommendation,
    features: prediction.features,
    distance_to_centroid: prediction.distance_to_centroid,
    outside_training_range: prediction.outside_training_range,
  };
}

function summarizeRiskItems(items: ProductStockRiskItem[]): StockRiskSummary {
  const summary: StockRiskSummary = {
    total_produk: items.length,
    kritis: 0,
    waspada: 0,
    aman: 0,
    tidak_berlaku: 0,
    belum_dikonfigurasi: 0,
  };

  for (const item of items) {
    switch (item.risk_category) {
      case 'Kritis':
        summary.kritis += 1;
        break;
      case 'Waspada':
        summary.waspada += 1;
        break;
      case 'Aman':
        summary.aman += 1;
        break;
      case 'Tidak Berlaku':
        summary.tidak_berlaku += 1;
        break;
      case 'Belum Dikonfigurasi':
        summary.belum_dikonfigurasi += 1;
        break;
    }
  }

  return summary;
}

export async function getMlServiceStatus() {
  const [status, modelInfo] = await Promise.all([
    mlClient.getStatus(),
    mlClient.getModelInfo(),
  ]);

  return {
    ml_service: {
      status: status.status,
      model_loaded: status.model_loaded,
      model_name: modelInfo.model_name,
      model_version: modelInfo.model_version,
      algorithm: modelInfo.algorithm,
      n_clusters: modelInfo.n_clusters,
      cluster_mapping: modelInfo.cluster_mapping,
      recommendations: modelInfo.recommendations,
      limitations: modelInfo.metadata['limitations'] ?? [],
    },
  };
}

export async function analyzeAllStockRisk(
  query: StockRiskListQuery,
): Promise<StockRiskAnalysisResponse> {
  const rows = await productRepository.findMany({
    where: {
      isDeleted: false,
      ...(query.id_kategori === undefined ? {} : { categoryId: query.id_kategori }),
    },
    orderBy: [{ name: 'asc' }],
  });

  const predictableRows: ProductRow[] = [];
  const unconfiguredRows: ProductRow[] = [];

  for (const row of rows) {
    const minStock = toNumber(row.minStock);
    if (row.inventoryType === 'FISIK' && minStock <= 0) {
      unconfiguredRows.push(row);
    } else {
      predictableRows.push(row);
    }
  }

  let modelVersion: string | null = null;
  const predictedItems: ProductStockRiskItem[] = [];

  for (let offset = 0; offset < predictableRows.length; offset += ML_BATCH_LIMIT) {
    const chunk = predictableRows.slice(offset, offset + ML_BATCH_LIMIT);
    const batchResp = await mlClient.predictBatch(chunk.map(toMlInput));
    modelVersion = batchResp.model_version;

    for (let i = 0; i < chunk.length; i += 1) {
      const row = chunk[i];
      const prediction = batchResp.predictions[i];
      if (row) {
        predictedItems.push(buildRiskItem(row, prediction ?? null));
      }
    }
  }

  const allItems: ProductStockRiskItem[] = [
    ...predictedItems,
    ...unconfiguredRows.map((row) => buildRiskItem(row, null)),
  ];

  allItems.sort((a, b) => {
    const prioDiff = RISK_SORT_PRIORITY[a.risk_category] - RISK_SORT_PRIORITY[b.risk_category];
    if (prioDiff !== 0) {
      return prioDiff;
    }
    return a.nama.localeCompare(b.nama, 'id');
  });

  const ringkasan = summarizeRiskItems(allItems);
  const filteredItems = query.risk_category
    ? allItems.filter((item) => item.risk_category === query.risk_category)
    : allItems;

  return {
    ringkasan,
    produk: filteredItems,
    model_version: modelVersion,
    waktu_analisis: new Date().toISOString(),
  };
}

export async function analyzeProductStockRisk(
  productId: string,
): Promise<SingleProductRiskResponse> {
  const row = await productRepository.findById(productId);

  if (!row || row.isDeleted) {
    throw new NotFoundError('Produk tidak ditemukan');
  }

  const minStock = toNumber(row.minStock);
  if (row.inventoryType === 'FISIK' && minStock <= 0) {
    return {
      analisis_risiko: buildRiskItem(row, null),
      model_version: null,
      waktu_analisis: new Date().toISOString(),
    };
  }

  const prediction = await mlClient.predictSingle(toMlInput(row));

  return {
    analisis_risiko: buildRiskItem(row, prediction),
    model_version: prediction.model_version,
    waktu_analisis: new Date().toISOString(),
  };
}
