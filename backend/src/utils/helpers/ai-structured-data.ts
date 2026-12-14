import type { AiStructuredDataItem } from '../../types/ai.type.ts';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function toStructuredDataItem(
  toolName: string,
  result: unknown,
): AiStructuredDataItem | null {
  if (!isRecord(result)) {
    return null;
  }

  if (
    result['ditemukan'] === false ||
    result['tersedia'] === false ||
    result['valid'] === false ||
    'error' in result
  ) {
    return null;
  }

  switch (toolName) {
    case 'search_products':
    case 'list_products_by_status': {
      const list = result['produk'];
      if (Array.isArray(list) && list.length > 0) {
        return { sumber: toolName, tipe: 'daftar_produk', data: list };
      }
      return null;
    }

    case 'get_product_detail': {
      const item = result['produk'];
      if (Array.isArray(item) && item.length > 0) {
        return { sumber: toolName, tipe: 'detail_produk', data: item };
      }
      if (isRecord(item)) {
        return { sumber: toolName, tipe: 'detail_produk', data: [item] };
      }
      return null;
    }

    case 'get_stock_summary': {
      const summary = result['ringkasan_stok'];
      if (isRecord(summary)) {
        return { sumber: toolName, tipe: 'ringkasan_stok', data: summary };
      }
      return null;
    }

    case 'get_restock_list': {
      const list = result['daftar_pengisian_ulang_stok'];
      if (Array.isArray(list) && list.length > 0) {
        return { sumber: toolName, tipe: 'daftar_restock', data: list };
      }
      return null;
    }

    case 'get_recent_movements': {
      const list = result['pergerakan_stok'];
      if (Array.isArray(list) && list.length > 0) {
        return { sumber: toolName, tipe: 'riwayat_pergerakan', data: list };
      }
      return null;
    }

    case 'list_categories': {
      const list = result['kategori'];
      if (Array.isArray(list) && list.length > 0) {
        return { sumber: toolName, tipe: 'daftar_kategori', data: list };
      }
      return null;
    }

    case 'get_stock_risk_analysis': {
      const list = result['produk'];
      if (Array.isArray(list) && list.length > 0) {
        return {
          sumber: toolName,
          tipe: 'analisis_risiko_stok',
          ringkasan: result['ringkasan'],
          data: list,
        };
      }
      return null;
    }

    case 'get_product_risk': {
      const item = result['analisis_risiko'];
      if (isRecord(item)) {
        return { sumber: toolName, tipe: 'analisis_risiko_produk', data: item };
      }
      return null;
    }

    case 'get_ml_model_status': {
      const status = result['ml_service'];
      if (isRecord(status)) {
        return { sumber: toolName, tipe: 'status_ml', data: status };
      }
      return null;
    }

    default:
      return null;
  }
}
