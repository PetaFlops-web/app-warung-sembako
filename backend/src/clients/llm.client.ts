import config, { type LlmProvider } from '../config/env.ts';
import { ServiceUnavailableError } from '../expectation/index.ts';
import type {
  AiToolDefinition,
  LlmChatMessage,
  LlmCompletionResult,
  LlmToolCall,
} from '../types/ai.type.ts';

const AI_UNAVAILABLE_MESSAGE =
  'AI Assistant sedang tidak tersedia saat ini. Silakan pantau stok secara langsung di halaman Produk atau Daftar Restock.';

interface ProviderConfig {
  provider: LlmProvider;
  apiKey: string;
  model: string;
  baseUrl?: string;
}

function resolveProviderConfig(provider: LlmProvider): ProviderConfig | null {
  if (provider === 'gemini' && config.llm.geminiApiKey) {
    return {
      provider: 'gemini',
      apiKey: config.llm.geminiApiKey,
      model: config.llm.geminiModel,
    };
  }

  if (provider === 'openai' && config.llm.openaiApiKey) {
    return {
      provider: 'openai',
      apiKey: config.llm.openaiApiKey,
      model: config.llm.openaiModel,
      baseUrl: config.llm.openaiBaseUrl,
    };
  }

  if (provider === 'groq' && config.llm.groqApiKey) {
    return {
      provider: 'groq',
      apiKey: config.llm.groqApiKey,
      model: config.llm.groqModel,
      baseUrl: 'https://api.groq.com/openai/v1',
    };
  }

  return null;
}

function safeJsonParse(raw: string): Record<string, unknown> {
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return parsed as Record<string, unknown>;
    }
    return { value: parsed };
  } catch {
    return { raw };
  }
}

async function callGemini(
  cfg: ProviderConfig,
  messages: LlmChatMessage[],
  tools: AiToolDefinition[],
): Promise<LlmCompletionResult> {
  const systemMessage = messages.find((m) => m.role === 'system')?.content;
  const contents: Array<Record<string, unknown>> = [];

  for (const msg of messages) {
    if (msg.role === 'system') {
      continue;
    }

    if (msg.role === 'user') {
      contents.push({
        role: 'user',
        parts: [{ text: msg.content }],
      });
      continue;
    }

    if (msg.role === 'assistant') {
      const parts: Array<Record<string, unknown>> = [];
      if (msg.content) {
        parts.push({ text: msg.content });
      }
      if (msg.toolCalls && msg.toolCalls.length > 0) {
        for (const tc of msg.toolCalls) {
          parts.push({
            functionCall: {
              name: tc.name,
              args: tc.arguments,
            },
            ...(tc.thoughtSignature ? { thoughtSignature: tc.thoughtSignature } : {}),
          });
        }
      }
      contents.push({ role: 'model', parts });
      continue;
    }

    if (msg.role === 'tool') {
      const responsePart = {
        functionResponse: {
          name: msg.toolName ?? 'unknown_tool',
          response: safeJsonParse(msg.content),
        },
      };
      const lastContent = contents[contents.length - 1];
      if (
        lastContent &&
        lastContent['role'] === 'user' &&
        Array.isArray(lastContent['parts']) &&
        (lastContent['parts'] as Array<Record<string, unknown>>).every(
          (p) => 'functionResponse' in p,
        )
      ) {
        (lastContent['parts'] as Array<Record<string, unknown>>).push(responsePart);
      } else {
        contents.push({
          role: 'user',
          parts: [responsePart],
        });
      }
    }
  }

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(cfg.model)}:generateContent?key=${encodeURIComponent(cfg.apiKey)}`;
  const body = {
    ...(systemMessage ? { systemInstruction: { parts: [{ text: systemMessage }] } } : {}),
    contents,
    tools: [
      {
        functionDeclarations: tools.map((tool) => {
          const hasProps = Object.keys(tool.parameters.properties).length > 0;
          return {
            name: tool.name,
            description: tool.description,
            ...(hasProps ? { parameters: tool.parameters } : {}),
          };
        }),
      },
    ],
    generationConfig: {
      temperature: 0.2,
    },
  };

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(config.llm.timeoutMs),
  });

  if (!response.ok) {
    throw new ServiceUnavailableError(AI_UNAVAILABLE_MESSAGE, 'AI_SERVICE_UNAVAILABLE');
  }

  const data = (await response.json()) as {
    candidates?: Array<{
      content?: {
        parts?: Array<{
          text?: string;
          thought?: boolean;
          thoughtSignature?: string;
          functionCall?: { name?: string; args?: Record<string, unknown> };
        }>;
      };
    }>;
  };

  const parts = data.candidates?.[0]?.content?.parts ?? [];
  const textParts: string[] = [];
  const toolCalls: LlmToolCall[] = [];

  for (let i = 0; i < parts.length; i += 1) {
    const part = parts[i];
    if (!part) continue;
    if (!part.thought && typeof part.text === 'string' && part.text.trim()) {
      textParts.push(part.text);
    }
    if (part.functionCall?.name) {
      toolCalls.push({
        id: `gemini_call_${Date.now()}_${i}`,
        name: part.functionCall.name,
        arguments: part.functionCall.args ?? {},
        ...(part.thoughtSignature ? { thoughtSignature: part.thoughtSignature } : {}),
      });
    }
  }

  return {
    content: textParts.length > 0 ? textParts.join('\n') : null,
    toolCalls,
  };
}

async function callOpenAiCompatible(
  cfg: ProviderConfig,
  messages: LlmChatMessage[],
  tools: AiToolDefinition[],
): Promise<LlmCompletionResult> {
  const mappedMessages = messages.map((msg) => {
    if (msg.role === 'assistant' && msg.toolCalls && msg.toolCalls.length > 0) {
      return {
        role: 'assistant',
        content: msg.content || null,
        tool_calls: msg.toolCalls.map((tc) => ({
          id: tc.id,
          type: 'function',
          function: {
            name: tc.name,
            arguments: JSON.stringify(tc.arguments),
          },
        })),
      };
    }

    if (msg.role === 'tool') {
      return {
        role: 'tool',
        tool_call_id: msg.toolCallId ?? '',
        content: msg.content,
      };
    }

    return {
      role: msg.role,
      content: msg.content,
    };
  });

  const body = {
    model: cfg.model,
    temperature: 0.2,
    messages: mappedMessages,
    tools: tools.map((tool) => ({
      type: 'function',
      function: {
        name: tool.name,
        description: tool.description,
        parameters: tool.parameters,
      },
    })),
    tool_choice: 'auto',
  };

  const response = await fetch(`${cfg.baseUrl}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${cfg.apiKey}`,
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(config.llm.timeoutMs),
  });

  if (!response.ok) {
    throw new ServiceUnavailableError(AI_UNAVAILABLE_MESSAGE, 'AI_SERVICE_UNAVAILABLE');
  }

  const data = (await response.json()) as {
    choices?: Array<{
      message?: {
        content?: string | null;
        tool_calls?: Array<{
          id?: string;
          function?: { name?: string; arguments?: string };
        }>;
      };
    }>;
  };

  const msg = data.choices?.[0]?.message;
  const toolCalls: LlmToolCall[] = (msg?.tool_calls ?? [])
    .filter((tc): tc is { id?: string; function: { name: string; arguments?: string } } =>
      Boolean(tc.function?.name),
    )
    .map((tc, index) => ({
      id: tc.id ?? `openai_call_${Date.now()}_${index}`,
      name: tc.function.name,
      arguments: tc.function.arguments ? safeJsonParse(tc.function.arguments) : {},
    }));

  return {
    content: msg?.content ?? null,
    toolCalls,
  };
}

async function callProvider(
  cfg: ProviderConfig,
  messages: LlmChatMessage[],
  tools: AiToolDefinition[],
): Promise<LlmCompletionResult> {
  if (cfg.provider === 'gemini') {
    return callGemini(cfg, messages, tools);
  }
  return callOpenAiCompatible(cfg, messages, tools);
}

export const llmClient = {
  completeChatWithTools: async (
    messages: LlmChatMessage[],
    tools: AiToolDefinition[],
  ): Promise<LlmCompletionResult> => {
    const candidates: ProviderConfig[] = [];
    const primary = resolveProviderConfig(config.llm.provider);
    if (primary) {
      candidates.push(primary);
    }

    if (
      config.llm.fallbackProvider &&
      config.llm.fallbackProvider !== config.llm.provider
    ) {
      const fallback = resolveProviderConfig(config.llm.fallbackProvider);
      if (fallback) {
        candidates.push(fallback);
      }
    }

    if (candidates.length === 0) {
      throw new ServiceUnavailableError(AI_UNAVAILABLE_MESSAGE, 'AI_SERVICE_UNAVAILABLE');
    }

    for (const candidate of candidates) {
      try {
        return await callProvider(candidate, messages, tools);
      } catch {
        // try next configured provider if available
      }
    }

    throw new ServiceUnavailableError(AI_UNAVAILABLE_MESSAGE, 'AI_SERVICE_UNAVAILABLE');
  },
};
