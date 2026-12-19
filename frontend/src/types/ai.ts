// Peran pengirim pesan pada riwayat percakapan AI.
export type ChatRole = 'USER' | 'ASSISTANT' | 'TOOL';

// Jenis payload data terstruktur yang dikembalikan oleh tool AI backend.
export type AiStructuredDataType =
  | 'daftar_produk'
  | 'detail_produk'
  | 'ringkasan_stok'
  | 'daftar_restock'
  | 'riwayat_pergerakan'
  | 'daftar_kategori'
  | 'analisis_risiko_stok'
  | 'analisis_risiko_produk'
  | 'status_ml';

// Item data terstruktur yang dilampirkan pada jawaban Assistant.
export interface AiStructuredDataItem {
  sumber: string;
  tipe: AiStructuredDataType;
  ringkasan?: unknown;
  data: unknown;
}

// Payload request untuk POST /api/ai/chat.
export interface AiChatRequest {
  id_percakapan?: string | null;
  pesan: string;
}

// Respons sukses dari POST /api/ai/chat.
export interface AiChatResponse {
  id_percakapan: string;
  judul: string;
  balasan: string;
  tool_digunakan: string[];
  data_terstruktur: AiStructuredDataItem[];
}

// Ringkasan sesi percakapan dari GET /api/ai/conversations.
export interface AiConversationSummary {
  id: string;
  judul: string;
  dibuat_pada: string;
  diperbarui_pada: string;
}

// Metadata pagination daftar percakapan AI.
export interface AiConversationListMeta {
  halaman: number;
  limit: number;
  totalData: number;
  totalPages: number;
}

// Hasil terstruktur GET /api/ai/conversations.
export interface AiConversationListResult {
  percakapan: AiConversationSummary[];
  meta: AiConversationListMeta;
}

// Item pesan dari GET /api/ai/conversations/:id/messages.
export interface AiMessageItem {
  id: string;
  peran: ChatRole;
  konten: string;
  nama_tool: string | null;
  data_tool: unknown;
  data_terstruktur?: AiStructuredDataItem[];
  dibuat_pada: string;
}

// Hasil terstruktur GET /api/ai/conversations/:id/messages.
export interface AiConversationDetailResult {
  percakapan: AiConversationSummary;
  pesan: AiMessageItem[];
}
