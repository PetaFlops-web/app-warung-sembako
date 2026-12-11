import { InternalServerError } from './internal-server-error.ts';
import type { ErrorCode } from './client-error.ts';

export class ServiceUnavailableError extends InternalServerError {
  override readonly statusCode = 503;

  constructor(
    message = 'Layanan eksternal sedang tidak tersedia',
    kode: ErrorCode = 'SERVICE_UNAVAILABLE',
  ) {
    super(message, kode);
    this.name = 'ServiceUnavailableError';
  }
}
