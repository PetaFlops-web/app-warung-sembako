import 'dotenv/config';

const TOKEN_AGE_PATTERN = /^\d+(s|m|h|d|w)$/;

type TokenAge = `${number}${'s' | 'm' | 'h' | 'd' | 'w'}`;

function requireTokenAge(value: string | undefined, name: string): TokenAge {
  if (!value || !TOKEN_AGE_PATTERN.test(value)) {
    throw new Error(`${name} wajib diisi dengan format <angka><s|m|h|d|w>, contoh: 7d`);
  }

  return value as TokenAge;
}

export type LlmProvider = 'gemini' | 'openai' | 'groq';

function parseProvider(value: string | undefined): LlmProvider | undefined {
  const normalized = value?.trim().toLowerCase();
  if (normalized === 'gemini' || normalized === 'openai' || normalized === 'groq') {
    return normalized;
  }
  return undefined;
}

function parsePositiveNumber(value: string | undefined, fallback: number): number {
  const num = Number(value);
  return Number.isFinite(num) && num > 0 ? num : fallback;
}

type Config = {
  server: {
    host: string;
    port: number;
  };
  jwt: {
    accessTokenKey: string;
    refreshTokenKey: string;
    accessTokenAge: number;
    refreshTokenAge: TokenAge;
  };
  mlService: {
    url: string;
    apiKey: string | undefined;
    timeoutMs: number;
  };
  llm: {
    provider: LlmProvider;
    fallbackProvider: LlmProvider | undefined;
    geminiApiKey: string | undefined;
    geminiModel: string;
    openaiApiKey: string | undefined;
    openaiModel: string;
    openaiBaseUrl: string;
    groqApiKey: string | undefined;
    groqModel: string;
    timeoutMs: number;
    historyLimit: number;
    rateLimitPerMinute: number;
  };
};

const rawMlUrl = process.env['ML_SERVICE_URL']?.trim() || 'http://localhost:8000';

const config: Config = {
  server: {
    host: process.env.HOST as string,
    port: Number(process.env.PORT),
  },
  jwt: {
    accessTokenKey: process.env.ACCESS_TOKEN_KEY as string,
    refreshTokenKey: process.env.REFRESH_TOKEN_KEY as string,
    accessTokenAge: Number(process.env.ACCESS_TOKEN_AGE),
    refreshTokenAge: requireTokenAge(process.env.REFRESH_TOKEN_AGE, 'REFRESH_TOKEN_AGE'),
  },
  mlService: {
    url: rawMlUrl.replace(/\/+$/, ''),
    apiKey: process.env['ML_API_KEY']?.trim() || undefined,
    timeoutMs: parsePositiveNumber(process.env['ML_TIMEOUT_MS'], 5000),
  },
  llm: {
    provider: parseProvider(process.env['LLM_PROVIDER']) ?? 'gemini',
    fallbackProvider: parseProvider(process.env['LLM_FALLBACK_PROVIDER']),
    geminiApiKey: process.env['GEMINI_API_KEY']?.trim() || undefined,
    geminiModel: process.env['GEMINI_MODEL']?.trim() || 'gemini-2.5-flash',
    openaiApiKey: process.env['OPENAI_API_KEY']?.trim() || undefined,
    openaiModel: process.env['OPENAI_MODEL']?.trim() || 'gpt-4o-mini',
    openaiBaseUrl: (process.env['OPENAI_BASE_URL']?.trim() || 'https://api.openai.com/v1').replace(/\/+$/, ''),
    groqApiKey: process.env['GROQ_API_KEY']?.trim() || undefined,
    groqModel: process.env['GROQ_MODEL']?.trim() || 'llama-3.3-70b-versatile',
    timeoutMs: parsePositiveNumber(process.env['LLM_TIMEOUT_MS'], 20000),
    historyLimit: parsePositiveNumber(process.env['AI_HISTORY_LIMIT'], 10),
    rateLimitPerMinute: parsePositiveNumber(process.env['AI_RATE_LIMIT_PER_MIN'], 20),
  },
};

export default config;
