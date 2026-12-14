import { ClientError, ERROR_CODE, type ErrorCode } from './client-error.ts';

export class TooManyRequestsError extends ClientError {
  constructor(
    message = 'Terlalu banyak permintaan. Silakan coba lagi sebentar.',
    kode: ErrorCode = ERROR_CODE.RATE_LIMITED,
  ) {
    super(message, 429, kode);
    this.name = 'TooManyRequestsError';
  }
}
