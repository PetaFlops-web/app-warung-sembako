import { z } from 'zod';

const RISK_CATEGORIES = [
  'Kritis',
  'Waspada',
  'Aman',
  'Tidak Berlaku',
  'Belum Dikonfigurasi',
] as const;

export const stockRiskQuerySchema = z.object({
  query: z.object({
    id_kategori: z.uuid('id_kategori harus UUID yang valid').optional(),
    risk_category: z
      .enum(
        RISK_CATEGORIES,
        'risk_category harus Kritis, Waspada, Aman, Tidak Berlaku, atau Belum Dikonfigurasi',
      )
      .optional(),
  }),
});

export const stockRiskProductParamSchema = z.object({
  params: z.object({ id: z.uuid('ID produk tidak valid') }),
});

export type StockRiskQueryInput = z.infer<typeof stockRiskQuerySchema>['query'];
