import { rateLimit } from 'express-rate-limit';
import { ClientError, ERROR_CODE } from '../expectation/index.ts';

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
