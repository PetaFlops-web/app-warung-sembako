import { z } from 'zod';

export const registerUserSchema = z.object({
  body: z.object({
    name: z.string("Nama wajib dikirim").trim().min(1, "Nama wajib dikirim").max(100, "Nama maksimal 100 karakter"),
    email: z.string("Email wajib dikirim").trim().email("Email tidak valid").max(150, "Email maksimal 150 karakter"),
    password: z.string("Kata sandi wajib dikirim").min(6, "Kata sandi minimal 6 karakter").max(128, "Kata sandi maksimal 128 karakter"),
    role: z.literal('KEEPER', 'Registrasi hanya diperbolehkan untuk role KEEPER').optional(),
  })
});

export const loginUserSchema = z.object({
  body: z.object({
    email: z.email("Email tidak valid"),
    password: z.string().min(6, "Kata sandi minimal 6 karakter"),
  })
});

export const refreshTokenSchema = z.object({
  body: z.object({
    token_penyegaran: z.string("Token penyegaran wajib dikirim").min(1, "Token penyegaran wajib dikirim"),
  })
});

export type registerUserInput = z.infer<typeof registerUserSchema>['body'];
export type loginUserInput = z.infer<typeof loginUserSchema>['body'];
export type refreshTokenInput = z.infer<typeof refreshTokenSchema>['body'];
