import config from '../config/env.ts';
import { ClientError, ERROR_CODE, ServiceUnavailableError } from '../expectation/index.ts';
import type {
  MlBatchPredictionResponse,
  MlClusteringInput,
  MlModelInfoResponse,
  MlPredictionResult,
  MlStatusResponse,
} from '../types/ml.type.ts';

const ML_UNAVAILABLE_MESSAGE = 'Layanan ML analisis risiko stok sedang tidak tersedia';

function buildHeaders(hasBody: boolean): Record<string, string> {
  const headers: Record<string, string> = {};

  if (hasBody) {
    headers['Content-Type'] = 'application/json';
  }

  if (config.mlService.apiKey) {
    headers['X-API-Key'] = config.mlService.apiKey;
  }

  return headers;
}

async function fetchWithRetry(url: string, init: RequestInit): Promise<Response> {
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      return await fetch(url, {
        ...init,
        signal: AbortSignal.timeout(config.mlService.timeoutMs),
      });
    } catch {
      // retry once on network/timeout error
    }
  }

  throw new ServiceUnavailableError(ML_UNAVAILABLE_MESSAGE, 'ML_SERVICE_UNAVAILABLE');
}

async function requestMl<T>(path: string, body?: unknown): Promise<T> {
  const url = `${config.mlService.url}${path}`;
  const hasBody = body !== undefined;
  const init: RequestInit = {
    method: hasBody ? 'POST' : 'GET',
    headers: buildHeaders(hasBody),
    ...(hasBody ? { body: JSON.stringify(body) } : {}),
  };

  const response = await fetchWithRetry(url, init);

  if (response.status === 400) {
    let errorMessage = 'Payload ke layanan ML tidak valid';
    try {
      const errBody = (await response.json()) as { errors?: Array<Record<string, string>> };
      const firstErr = errBody.errors?.[0];
      if (firstErr) {
        errorMessage = Object.values(firstErr)[0] ?? errorMessage;
      }
    } catch {
      // keep default error message
    }
    throw new ClientError(errorMessage, 400, ERROR_CODE.BAD_REQUEST);
  }

  if (!response.ok) {
    throw new ServiceUnavailableError(ML_UNAVAILABLE_MESSAGE, 'ML_SERVICE_UNAVAILABLE');
  }

  return (await response.json()) as T;
}

export const mlClient = {
  getStatus: () => requestMl<MlStatusResponse>('/api/v1/clustering/status'),

  getModelInfo: () => requestMl<MlModelInfoResponse>('/api/v1/clustering/model-info'),

  predictSingle: (payload: MlClusteringInput) =>
    requestMl<MlPredictionResult>('/api/v1/clustering/predict', payload),

  predictBatch: (products: MlClusteringInput[]) =>
    requestMl<MlBatchPredictionResponse>('/api/v1/clustering/predict-batch', { products }),
};
