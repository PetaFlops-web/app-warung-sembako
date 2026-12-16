import { z } from 'zod';

const PESAN_SCHEMA = z
  .string('Pesan wajib dikirim')
  .trim()
  .min(1, 'Pesan tidak boleh kosong')
  .max(500, 'Pesan maksimal 500 karakter');

const ID_PERCAKAPAN_SCHEMA = z.uuid('id_percakapan harus UUID yang valid');

export const aiChatSchema = z.object({
  body: z
    .object({
      id_percakapan: ID_PERCAKAPAN_SCHEMA.nullable().optional(),
      conversationId: ID_PERCAKAPAN_SCHEMA.nullable().optional(),
      pesan: PESAN_SCHEMA.optional(),
      message: PESAN_SCHEMA.optional(),
    })
    .superRefine((val, ctx) => {
      const text = val.pesan ?? val.message;
      if (!text) {
        ctx.addIssue({
          code: 'custom',
          path: ['pesan'],
          message: 'Pesan wajib dikirim (1-500 karakter)',
        });
      }
    }),
});

export const conversationIdParamSchema = z.object({
  params: z.object({
    id: z.uuid('ID percakapan tidak valid'),
  }),
});

export const listConversationsQuerySchema = z.object({
  query: z.object({
    halaman: z.string().regex(/^\d+$/, 'halaman harus bilangan bulat positif').optional(),
    limit: z.string().regex(/^\d+$/, 'limit harus bilangan bulat positif').optional(),
  }),
});

export type AiChatBody = z.infer<typeof aiChatSchema>['body'];
export type ListConversationsQuery = z.infer<typeof listConversationsQuerySchema>['query'];
