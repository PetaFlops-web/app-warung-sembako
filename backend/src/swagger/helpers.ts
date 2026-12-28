export const bearerSecurity = [{ BearerAuth: [] }];

export function jsonContent(schemaName: string) {
  return {
    'application/json': {
      schema: { $ref: `#/components/schemas/${schemaName}` },
    },
  };
}

export function jsonResponse(description: string, schemaName: string) {
  return {
    description,
    content: jsonContent(schemaName),
  };
}

export const ERROR_RESPONSES = {
  400: { $ref: '#/components/responses/BadRequest' },
  401: { $ref: '#/components/responses/Unauthorized' },
  403: { $ref: '#/components/responses/Forbidden' },
  404: { $ref: '#/components/responses/NotFound' },
  409: { $ref: '#/components/responses/Conflict' },
  429: { $ref: '#/components/responses/TooManyRequests' },
  500: { $ref: '#/components/responses/InternalServerError' },
  503: { $ref: '#/components/responses/ServiceUnavailable' },
} as const;

type ErrorCodeStatus = keyof typeof ERROR_RESPONSES;

export function pickErrors(...codes: ErrorCodeStatus[]) {
  const result: Record<number, { $ref: string }> = {};
  for (const code of codes) {
    result[code] = ERROR_RESPONSES[code];
  }
  return result;
}

export function uuidPathParam(description: string) {
  return {
    name: 'id',
    in: 'path',
    required: true,
    description,
    schema: { type: 'string', format: 'uuid' },
  };
}

export function intIdPathParam(description: string) {
  return {
    name: 'id',
    in: 'path',
    required: true,
    description,
    schema: { type: 'integer', minimum: 1 },
  };
}

export const paginationQueryParams = [
  {
    name: 'halaman',
    in: 'query',
    required: false,
    description: 'Nomor halaman (mulai dari 1, default 1)',
    schema: { type: 'integer', minimum: 1, default: 1 },
  },
  {
    name: 'limit',
    in: 'query',
    required: false,
    description: 'Jumlah data per halaman (1-100, default 20)',
    schema: { type: 'integer', minimum: 1, maximum: 100, default: 20 },
  },
] as const;
