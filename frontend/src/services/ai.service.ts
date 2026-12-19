import { apiClient, normalizeApiError } from '../api/client';
import type {
  AiChatRequest,
  AiChatResponse,
  AiConversationDetailResult,
  AiConversationListResult,
  AiConversationSummary,
  AiMessageItem,
} from '../types/ai';

interface AiListConversationsMetadataDto {
  halaman: number;
  limit: number;
  total_data: number;
  total_halaman: number;
}

interface AiListConversationsResponseDto {
  percakapan: AiConversationSummary[];
  metadata: AiListConversationsMetadataDto;
}

interface AiConversationMessagesResponseDto {
  percakapan: AiConversationSummary;
  pesan: AiMessageItem[];
}

// Mengirim pesan chat ke asisten AI melalui POST /api/ai/chat dengan timeout lebih panjang untuk tool calling.
export async function sendAiChatMessage(payload: AiChatRequest): Promise<AiChatResponse> {
  try {
    const response = await apiClient.post<AiChatResponse>(
      '/ai/chat',
      {
        ...(payload.id_percakapan ? { id_percakapan: payload.id_percakapan } : {}),
        pesan: payload.pesan,
      },
      { timeout: 60000 },
    );

    return response.data;
  } catch (error) {
    throw normalizeApiError(error);
  }
}

// Mengambil daftar riwayat percakapan milik pengguna dari GET /api/ai/conversations.
export async function getAiConversations(params?: {
  halaman?: number;
  limit?: number;
}): Promise<AiConversationListResult> {
  try {
    const response = await apiClient.get<AiListConversationsResponseDto>('/ai/conversations', {
      params: {
        ...(params?.halaman !== undefined ? { halaman: String(params.halaman) } : {}),
        ...(params?.limit !== undefined ? { limit: String(params.limit) } : {}),
      },
    });

    const meta = response.data.metadata;
    return {
      percakapan: response.data.percakapan,
      meta: {
        halaman: meta.halaman,
        limit: meta.limit,
        totalData: meta.total_data,
        totalPages: meta.total_halaman,
      },
    };
  } catch (error) {
    throw normalizeApiError(error);
  }
}

// Mengambil seluruh pesan beserta data terstruktur dari GET /api/ai/conversations/:id/messages.
export async function getAiConversationMessages(
  conversationId: string,
): Promise<AiConversationDetailResult> {
  try {
    const response = await apiClient.get<AiConversationMessagesResponseDto>(
      `/ai/conversations/${conversationId}/messages`,
    );

    return response.data;
  } catch (error) {
    throw normalizeApiError(error);
  }
}

// Menghapus satu sesi percakapan AI melalui DELETE /api/ai/conversations/:id.
export async function deleteAiConversation(conversationId: string): Promise<void> {
  try {
    await apiClient.delete(`/ai/conversations/${conversationId}`);
  } catch (error) {
    throw normalizeApiError(error);
  }
}
