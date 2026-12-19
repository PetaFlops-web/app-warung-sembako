import type { AiConversationSummary, AiMessageItem } from '../../types/ai';
import { STOCK_RISK_DUMMY } from './analytics';

export const AI_CONVERSATIONS_DUMMY: AiConversationSummary[] = [
  {
    id: 'mock-conv-1',
    judul: 'Analisis risiko stok ML clustering hari ini',
    dibuat_pada: '2026-12-18T17:10:00.000Z',
    diperbarui_pada: '2026-12-18T17:15:00.000Z',
  },
  {
    id: 'mock-conv-2',
    judul: 'Prioritas restock sembako utama',
    dibuat_pada: '2026-12-18T12:00:00.000Z',
    diperbarui_pada: '2026-12-18T12:05:00.000Z',
  },
];

export const AI_MESSAGES_DUMMY: Record<string, AiMessageItem[]> = {
  'mock-conv-1': [
    {
      id: 'mock-msg-1',
      peran: 'USER',
      konten: 'Bagaimana hasil analisis risiko stok dari ML clustering saat ini?',
      nama_tool: null,
      data_tool: null,
      dibuat_pada: '2026-12-18T17:10:00.000Z',
    },
    {
      id: 'mock-msg-2',
      peran: 'ASSISTANT',
      konten:
        'Berdasarkan hasil klasterisasi K-Means (model v1.0.0), terdapat 2 produk di klaster Kritis (Minyak Goreng Bimoli 1L dan Beras Ramos 5kg) serta 1 produk di klaster Waspada (Gula Pasir Gulaku 1kg). Disarankan segera melakukan restock pada dua produk Kritis terlebih dahulu.',
      nama_tool: null,
      data_tool: null,
      data_terstruktur: [
        {
          sumber: 'get_stock_risk_analysis',
          tipe: 'analisis_risiko_stok',
          ringkasan: STOCK_RISK_DUMMY.ringkasan,
          data: STOCK_RISK_DUMMY.produk.slice(0, 4),
        },
      ],
      dibuat_pada: '2026-12-18T17:10:04.000Z',
    },
  ],
  'mock-conv-2': [
    {
      id: 'mock-msg-3',
      peran: 'USER',
      konten: 'Apa saja barang yang perlu direstock segera?',
      nama_tool: null,
      data_tool: null,
      dibuat_pada: '2026-12-18T12:00:00.000Z',
    },
    {
      id: 'mock-msg-4',
      peran: 'ASSISTANT',
      konten:
        'Saat ini ada 3 produk yang berada di bawah batas minimum. Prioritas pertama adalah Minyak Goreng Bimoli 1L karena stoknya sudah 0 liter.',
      nama_tool: null,
      data_tool: null,
      data_terstruktur: [
        {
          sumber: 'get_restock_list',
          tipe: 'daftar_restock',
          data: [
            {
              id_produk: 'mock-prod-1',
              nama: 'Minyak Goreng Bimoli 1L',
              kategori: { id: 'cat-1', nama: 'Sembako Utama' },
              satuan: 'liter',
              jumlah_stok: 0,
              stok_minimum: 10,
              selisih_ke_stok_minimum: -10,
              status_stok: 'HABIS',
              status_stok_kode: 'OUT_OF_STOCK',
            },
            {
              id_produk: 'mock-prod-2',
              nama: 'Beras Ramos 5kg',
              kategori: { id: 'cat-1', nama: 'Sembako Utama' },
              satuan: 'karung',
              jumlah_stok: 2,
              stok_minimum: 8,
              selisih_ke_stok_minimum: -6,
              status_stok: 'MENIPIS',
              status_stok_kode: 'LOW',
            },
          ],
        },
      ],
      dibuat_pada: '2026-12-18T12:00:03.000Z',
    },
  ],
};
