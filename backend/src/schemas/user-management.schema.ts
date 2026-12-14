import { z } from 'zod';

const NAMA_PENGGUNA = z
  .string('Nama wajib dikirim')
  .trim()
  .min(1, 'Nama wajib dikirim')
  .max(100, 'Nama maksimal 100 karakter');

const EMAIL_PENGGUNA = z
  .string('Email wajib dikirim')
  .trim()
  .email('Email tidak valid')
  .max(150, 'Email maksimal 150 karakter');

const KATA_SANDI = z
  .string('Kata sandi wajib dikirim')
  .min(6, 'Kata sandi minimal 6 karakter')
  .max(128, 'Kata sandi maksimal 128 karakter');

export const userIdParamSchema = z.object({
  params: z.object({
    id: z.string().regex(/^[1-9]\d*$/, 'ID pengguna harus bilangan bulat positif'),
  }),
});

export const listUsersQuerySchema = z.object({
  query: z.object({
    q: z.string().max(100, 'Kata kunci maksimal 100 karakter').optional(),
    aktif: z.enum(['true', 'false', 'all'], 'aktif harus true, false, atau all').optional(),
    halaman: z.string().regex(/^\d+$/, 'halaman harus bilangan bulat positif').optional(),
    limit: z.string().regex(/^\d+$/, 'limit harus bilangan bulat positif').optional(),
  }),
});

export const createKeeperSchema = z.object({
  body: z
    .object({
      nama: NAMA_PENGGUNA,
      email: EMAIL_PENGGUNA,
      password: KATA_SANDI.optional(),
      kata_sandi: KATA_SANDI.optional(),
    })
    .superRefine((data, ctx) => {
      if (data.password === undefined && data.kata_sandi === undefined) {
        ctx.addIssue({
          code: 'custom',
          path: ['password'],
          message: 'Kata sandi wajib dikirim',
        });
      }
    }),
});

export const updateKeeperSchema = z.object({
  body: z
    .object({
      nama: NAMA_PENGGUNA.optional(),
      email: EMAIL_PENGGUNA.optional(),
      password: KATA_SANDI.optional(),
      kata_sandi: KATA_SANDI.optional(),
      aktif: z.boolean('aktif harus boolean').optional(),
    })
    .refine((body) => Object.keys(body).length > 0, 'Minimal satu field harus dikirim'),
});

export type createKeeperInput = z.infer<typeof createKeeperSchema>['body'];
export type updateKeeperInput = z.infer<typeof updateKeeperSchema>['body'];
