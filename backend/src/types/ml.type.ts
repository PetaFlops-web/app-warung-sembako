import type { JenisPersediaan, MlInventoryType, StockStatus } from '../utils/helpers/stock-status.ts';
import type { ProductCategoryRef } from './product.type.ts';

export type MlRiskCategory = 'Kritis' | 'Waspada' | 'Aman' | 'Tidak Berlaku';
export type ProductRiskStatus = MlRiskCategory | 'Belum Dikonfigurasi';

export interface MlClusteringInput {
  product_id?: string | null;
  jumlah_stok?: number | null;
  batas_minimum?: number | null;
  jenis_pengelolaan: MlInventoryType;
}

export interface MlClusteringFeatures {
  rasio_stok_minimum: number;
  selisih_stok: number;
}

export interface MlPredictionResult {
  product_id: string | null;
  cluster_id: number | null;
  risk_category: MlRiskCategory;
  recommendation: string;
  features: MlClusteringFeatures | null;
  distance_to_centroid: number | null;
  outside_training_range: boolean | null;
  model_version: string;
}

export interface MlBatchPredictionResponse {
  total: number;
  summary: Record<string, number>;
  predictions: MlPredictionResult[];
  model_version: string;
}

export interface MlStatusResponse {
  service: string;
  algorithm: string;
  model_loaded: boolean;
  status: string;
  message: string;
  model_version: string | null;
  n_clusters: number | null;
}

export interface MlModelInfoResponse {
  model_name: string;
  model_version: string;
  algorithm: string;
  n_clusters: number;
  input_features: string[];
  model_features: string[];
  cluster_mapping: Record<string, string>;
  recommendations: Record<string, string>;
  distance_thresholds: Record<string, number>;
  metadata: Record<string, unknown>;
}

export interface StockRiskListQuery {
  id_kategori?: string | undefined;
  risk_category?: ProductRiskStatus | undefined;
}

export interface ProductStockRiskItem {
  id_produk: string;
  nama: string;
  kategori: ProductCategoryRef;
  satuan: string;
  pemasok: string | null;
  harga_beli: number;
  harga_jual: number;
  jumlah_stok: number;
  stok_minimum: number;
  status_stok: StockStatus;
  jenis_persediaan: JenisPersediaan;
  cluster_id: number | null;
  risk_category: ProductRiskStatus;
  recommendation: string;
  features: MlClusteringFeatures | null;
  distance_to_centroid: number | null;
  outside_training_range: boolean | null;
}

export interface StockRiskSummary {
  total_produk: number;
  kritis: number;
  waspada: number;
  aman: number;
  tidak_berlaku: number;
  belum_dikonfigurasi: number;
}

export interface StockRiskAnalysisResponse {
  ringkasan: StockRiskSummary;
  produk: ProductStockRiskItem[];
  model_version: string | null;
  waktu_analisis: string;
}

export interface SingleProductRiskResponse {
  analisis_risiko: ProductStockRiskItem;
  model_version: string | null;
  waktu_analisis: string;
}
