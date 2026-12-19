import type { ProductCategoryRef, StockStatus } from './product';

// Kategori risiko hasil model K-Means ML Service.
export type MlRiskCategory = 'Kritis' | 'Waspada' | 'Aman' | 'Tidak Berlaku';

// Kategori risiko produk lengkap termasuk produk fisik yang belum memiliki stok minimum > 0.
export type ProductRiskStatus = MlRiskCategory | 'Belum Dikonfigurasi';

// Fitur turunan yang dihitung oleh ML Service untuk setiap produk.
export interface MlClusteringFeatures {
  rasio_stok_minimum: number;
  selisih_stok: number;
}

// Item hasil analisis klasterisasi risiko stok per produk dari GET /api/analytics/stock-risk.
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
  status_stok: StockStatus | null;
  jenis_persediaan: 'fisik' | 'non-fisik';
  cluster_id: number | null;
  risk_category: ProductRiskStatus;
  recommendation: string;
  features: MlClusteringFeatures | null;
  distance_to_centroid: number | null;
  outside_training_range: boolean | null;
}

// Ringkasan jumlah produk per kategori risiko dari backend.
export interface StockRiskSummary {
  total_produk: number;
  kritis: number;
  waspada: number;
  aman: number;
  tidak_berlaku: number;
  belum_dikonfigurasi: number;
}

// Respons lengkap GET /api/analytics/stock-risk.
export interface StockRiskAnalysisResponse {
  ringkasan: StockRiskSummary;
  produk: ProductStockRiskItem[];
  model_version: string | null;
  waktu_analisis: string;
}

// Respons lengkap GET /api/analytics/stock-risk/:id.
export interface SingleProductRiskResponse {
  analisis_risiko: ProductStockRiskItem;
  model_version: string | null;
  waktu_analisis: string;
}

// Informasi kesehatan dan metadata model ML dari GET /api/analytics/ml-status.
export interface MlServiceStatusInfo {
  status: string;
  model_loaded: boolean;
  model_name: string;
  model_version: string;
  algorithm: string;
  n_clusters: number;
  cluster_mapping: Record<string, string>;
  recommendations: Record<string, string>;
  limitations: string[];
}

// Query filter opsional untuk endpoint analisis risiko stok.
export interface StockRiskQueryParams {
  id_kategori?: string;
  risk_category?: ProductRiskStatus;
}
