import type { BuzzLevel, SocialBuzz } from '@solbrief/shared';

// Grok Responses API for x_search
const XAI_RESPONSES_URL = 'https://api.x.ai/v1/responses';
const MODEL = 'grok-4-1-fast-reasoning';

interface XaiResponsePayload {
  output: Array<{
    type: string;
    content?: Array<{
      type: string;
      text?: string;
    }>;
  }>;
}

function extractResponseText(payload: XaiResponsePayload): string {
  const output = payload?.output;
  if (!output || !Array.isArray(output)) {
    throw new Error('xAI response is empty or malformed.');
  }

  for (const item of output) {
    if (item.type === 'message' && Array.isArray(item.content)) {
      for (const contentItem of item.content) {
        if (contentItem.type === 'output_text' && contentItem.text) {
          return contentItem.text.trim();
        }
      }
    }
  }

  throw new Error('xAI response did not include textual content.');
}

function getBuzzLevel(mentions: number): BuzzLevel {
  if (mentions >= 50) return 'hot';
  if (mentions >= 10) return 'warm';
  return 'quiet';
}

// Schema for structured buzz output
const buzzSchema = {
  name: 'social_buzz_response',
  schema: {
    type: 'object',
    properties: {
      tokens: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            symbol: { type: 'string' },
            recentMentions: { type: 'integer' },
          },
          required: ['symbol', 'recentMentions'],
        },
      },
    },
    required: ['tokens'],
  },
};

// Fetches social buzz for multiple tokens in one API call
export async function fetchSocialBuzz(
  apiKey: string,
  symbols: string[]
): Promise<Map<string, SocialBuzz>> {
  const buzzMap = new Map<string, SocialBuzz>();

  if (symbols.length === 0) return buzzMap;

  const prompt = `Search X/Twitter for recent mentions of these Solana crypto tokens in the last 24 hours. For each token, estimate how many recent tweets/posts mention it.

Tokens to search: ${symbols.join(', ')}

For each token, search for "$SYMBOL" (with dollar sign) and the token name. Return the approximate number of recent mentions found.`;

  try {
    const response = await fetch(XAI_RESPONSES_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: MODEL,
        input: [{ role: 'user', content: prompt }],
        tools: [{ type: 'x_search' }],
        text: {
          format: {
            type: 'json_schema',
            name: buzzSchema.name,
            schema: buzzSchema.schema,
          },
        },
      }),
    });

    if (!response.ok) {
      console.error('Social buzz fetch failed:', response.status);
      return buzzMap;
    }

    const payload = (await response.json()) as XaiResponsePayload;
    const text = extractResponseText(payload);

    const parsed = JSON.parse(text) as {
      tokens: { symbol: string; recentMentions: number }[];
    };

    for (const token of parsed.tokens) {
      const symbol = token.symbol.toUpperCase();
      buzzMap.set(symbol, {
        level: getBuzzLevel(token.recentMentions),
        recentMentions: token.recentMentions,
      });
    }
  } catch (error) {
    console.error('Failed to fetch social buzz:', error);
  }

  return buzzMap;
}
