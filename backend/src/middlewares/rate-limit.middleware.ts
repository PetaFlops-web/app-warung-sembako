import type { Request, Response, NextFunction } from 'express';
import { rateLimit } from 'express-rate-limit';
import { ClientError, ERROR_CODE, TooManyRequestsError } from '../expectation/index.ts';

const WINDOW_MS = 15 * 60 * 1000; // 15 menit

// Teruskan ke errorHandler agar bentuk respons 429 sama dengan error lain.
function rejectTooMany(message: string) {
  return () => {
    throw new ClientError(message, 429, ERROR_CODE.RATE_LIMITED);
  };
}

// Brute-force password
export const loginLimiter = rateLimit({
  windowMs: WINDOW_MS,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  handler: rejectTooMany('Terlalu banyak percobaan. Coba lagi dalam beberapa menit.'),
});

// Register & refresh: cegah spam, lebih longgar.
export const authLimiter = rateLimit({
  windowMs: WINDOW_MS,
  limit: 30,
  standardHeaders: true,
  legacyHeaders: false,
  handler: rejectTooMany('Terlalu banyak permintaan. Coba lagi dalam beberapa menit.'),
});

interface Bucket {
  count: number;
  resetAt: number;
}

// shortcut: hitungan disimpan in-memory per proses, pindah ke Redis jika backend dijalankan >1 instance.
export function createUserRateLimiter(maxRequests: number, windowMs = 60_000) {
  const buckets = new Map<string, Bucket>();

  return (req: Request, _res: Response, next: NextFunction): void => {
    const key = req.user?.sub !== undefined ? `user:${req.user.sub}` : `ip:${req.ip ?? 'unknown'}`;
    const now = Date.now();
    const existing = buckets.get(key);

    if (!existing || existing.resetAt <= now) {
      buckets.set(key, { count: 1, resetAt: now + windowMs });
      next();
      return;
    }

    if (existing.count >= maxRequests) {
      next(
        new TooManyRequestsError(
          `Batas permintaan AI Assistant tercapai (${maxRequests} permintaan/menit). Silakan tunggu sebentar.`,
        ),
      );
      return;
    }

    existing.count += 1;
    next();
  };
}
