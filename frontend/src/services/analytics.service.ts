import { apiClient, normalizeApiError } from '../api/client';
import type {
  MlServiceStatusInfo,
  SingleProductRiskResponse,
  StockRiskAnalysisResponse,
  StockRiskQueryParams,
} from '../types/analytics';

interface MlStatusResponseDto {
  ml_service: {
    status: string;
    model_loaded: boolean;
    model_name: string;
    model_version: string;
    algorithm: string;
    n_clusters: number;
    cluster_mapping: Record<string, string>;
    recommendations: Record<string, string>;
    limitations?: unknown;
  };
}

// Mengambil status dan metadata model klasterisasi ML dari GET /api/analytics/ml-status.
export async function getMlStatus(): Promise<MlServiceStatusInfo> {
  try {
    const response = await apiClient.get<MlStatusResponseDto>('/analytics/ml-status');
    const ml = response.data.ml_service;

    return {
      status: ml.status,
      model_loaded: ml.model_loaded,
      model_name: ml.model_name,
      model_version: ml.model_version,
      algorithm: ml.algorithm,
      n_clusters: ml.n_clusters,
      cluster_mapping: ml.cluster_mapping ?? {},
      recommendations: ml.recommendations ?? {},
      limitations: Array.isArray(ml.limitations)
        ? ml.limitations.filter((item): item is string => typeof item === 'string')
        : [],
    };
  } catch (error) {
    throw normalizeApiError(error);
  }
}

// Mengambil analisis risiko stok seluruh produk aktif dari GET /api/analytics/stock-risk.
export async function getStockRiskAnalysis(
  params?: StockRiskQueryParams,
): Promise<StockRiskAnalysisResponse> {
  try {
    const response = await apiClient.get<StockRiskAnalysisResponse>('/analytics/stock-risk', {
      params: {
        ...(params?.id_kategori ? { id_kategori: params.id_kategori } : {}),
        ...(params?.risk_category ? { risk_category: params.risk_category } : {}),
      },
    });

    return response.data;
  } catch (error) {
    throw normalizeApiError(error);
  }
}

// Mengambil analisis risiko ML untuk satu produk dari GET /api/analytics/stock-risk/:id.
export async function getProductStockRisk(
  productId: string,
): Promise<SingleProductRiskResponse> {
  try {
    const response = await apiClient.get<SingleProductRiskResponse>(
      `/analytics/stock-risk/${productId}`,
    );

    return response.data;
  } catch (error) {
    throw normalizeApiError(error);
  }
}
