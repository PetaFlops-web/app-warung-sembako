import type { Request, Response, NextFunction } from 'express';
import { TooManyRequestsError } from '../expectation/index.ts';

interface Bucket {
  count: number;
  resetAt: number;
}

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
