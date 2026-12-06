import { z } from 'zod';

const OPENROUTER_URL = 'https://openrouter.ai/api/v1/chat/completions';
const OPENROUTER_MODEL = 'google/gemma-4-26b-a4b-it';

export class OpenRouterError extends Error {
  status: number;
  constructor(message: string, status = 500) {
    super(message);
    this.name = 'OpenRouterError';
    this.status = status;
  }
}

function extractJsonObject(rawText: string): string {
  const trimmed = rawText.trim();
  const fenceMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenceMatch ? fenceMatch[1].trim() : trimmed;
  const firstBrace = candidate.indexOf('{');
  const lastBrace = candidate.lastIndexOf('}');
  if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
    return candidate.slice(firstBrace, lastBrace + 1);
  }
  return candidate;
}

async function fetchWithTimeout(
  url: string,
  init: RequestInit,
  timeoutMs = 20000
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

export async function callOpenRouterJson<T>(options: {
  systemPrompt: string;
  userPrompt: string;
  schema: z.ZodSchema<T>;
  temperature?: number;
  maxTokens?: number;
}): Promise<T> {
  const apiKey = process.env.OPENROUTER_API_KEY?.trim();
  if (!apiKey) {
    throw new OpenRouterError(
      'OPENROUTER_API_KEY is not configured. Please add your OpenRouter key in Settings > Secrets.',
      503
    );
  }

  const appUrl = process.env.APP_URL || 'http://localhost:3000';
  const maxAttempts = 3;
  let lastError: Error | null = null;
  let promptAdjustment = '';

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      const response = await fetchWithTimeout(
        OPENROUTER_URL,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${apiKey}`,
            'Content-Type': 'application/json',
            'HTTP-Referer': appUrl,
            'X-Title': 'ThinkCode',
          },
          body: JSON.stringify({
            model: OPENROUTER_MODEL,
            messages: [
              { role: 'system', content: options.systemPrompt },
              {
                role: 'user',
                content: promptAdjustment
                  ? `${options.userPrompt}\n\n${promptAdjustment}`
                  : options.userPrompt,
              },
            ],
            response_format: { type: 'json_object' },
            temperature: options.temperature ?? 0.3,
            max_tokens: options.maxTokens ?? 800,
          }),
        },
        22000
      );

      if (!response.ok) {
        const errorBody = await response.text().catch(() => '');
        let parsedMsg = '';
        try {
          const parsed = JSON.parse(errorBody) as { error?: { message?: string } };
          parsedMsg = parsed.error?.message || '';
        } catch {
          parsedMsg = errorBody;
        }

        if (response.status === 401 || response.status === 403) {
          throw new OpenRouterError(
            'OpenRouter API key is invalid or unauthorized. Please check OPENROUTER_API_KEY.',
            response.status
          );
        }
        if (response.status === 402) {
          throw new OpenRouterError(
            'OpenRouter account has insufficient credits for this request.',
            402
          );
        }
        if ((response.status === 429 || response.status === 502 || response.status >= 500) && attempt < maxAttempts) {
          await new Promise((r) => setTimeout(r, 500 * attempt));
          continue;
        }
        throw new OpenRouterError(
          parsedMsg || `OpenRouter request failed with status ${response.status}.`,
          response.status
        );
      }

      const json = (await response.json()) as {
        choices?: Array<{ message?: { content?: string } }>;
      };
      const rawContent = json.choices?.[0]?.message?.content;
      if (!rawContent) {
        throw new OpenRouterError('OpenRouter returned an empty completion.', 502);
      }

      const extracted = extractJsonObject(rawContent);
      const parsedObj = JSON.parse(extracted);
      const validated = options.schema.parse(parsedObj);
      return validated;
    } catch (err) {
      if (err instanceof OpenRouterError && (err.status === 401 || err.status === 402 || err.status === 403)) {
        throw err;
      }
      lastError = err instanceof Error ? err : new Error('OpenRouter request failed.');
      promptAdjustment =
        'IMPORTANT: Return ONLY a valid raw JSON object matching the requested schema. No markdown fences, no extra prose.';
      if (attempt < maxAttempts) {
        await new Promise((r) => setTimeout(r, 350 * attempt));
      }
    }
  }

  throw lastError || new OpenRouterError('Failed to get a valid response from OpenRouter.', 502);
}
