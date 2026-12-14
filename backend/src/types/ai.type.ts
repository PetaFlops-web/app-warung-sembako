export type ChatRole = 'USER' | 'ASSISTANT' | 'TOOL';

export interface ToolJsonSchema {
  type: 'object';
  properties: Record<string, Record<string, unknown>>;
  required?: string[];
}

export interface AiToolDefinition {
  name: string;
  description: string;
  parameters: ToolJsonSchema;
}

export interface LlmToolCall {
  id: string;
  name: string;
  arguments: Record<string, unknown>;
  thoughtSignature?: string | undefined;
}

export interface LlmChatMessage {
  role: 'system' | 'user' | 'assistant' | 'tool';
  content: string;
  toolCallId?: string | undefined;
  toolName?: string | undefined;
  toolCalls?: LlmToolCall[] | undefined;
}

export interface LlmCompletionResult {
  content: string | null;
  toolCalls: LlmToolCall[];
}

export interface AiChatInput {
  id_percakapan?: string | null | undefined;
  pesan: string;
}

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

export interface AiStructuredDataItem {
  sumber: string;
  tipe: AiStructuredDataType;
  ringkasan?: unknown;
  data: unknown;
}

export interface AiChatResponse {
  id_percakapan: string;
  judul: string;
  balasan: string;
  tool_digunakan: string[];
  data_terstruktur: AiStructuredDataItem[];
}

export interface AiConversationSummary {
  id: string;
  judul: string;
  dibuat_pada: string;
  diperbarui_pada: string;
}

export interface AiMessageItem {
  id: string;
  peran: ChatRole;
  konten: string;
  nama_tool: string | null;
  data_tool: unknown;
  data_terstruktur?: AiStructuredDataItem[] | undefined;
  dibuat_pada: string;
}

export interface AiListConversationsQuery {
  halaman?: string | undefined;
  limit?: string | undefined;
}
