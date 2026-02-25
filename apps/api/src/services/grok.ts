import type { TraderType, DigestContent, InsightType } from '@solbrief/shared';
import {
  TRADER_TYPE_SYSTEM_PROMPTS,
  buildDigestUserPrompt,
  buildWatchlistUserPrompt,
  watchlistSystemPrompt,
  digestSchema,
} from './prompts/digest';

// Grok (xAI) Responses API - used for agentic requests with web search tools
// Uses structured outputs (JSON schema) to guarantee parseable responses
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

// Strips Grok citation markup from text
// Grok returns citations in two formats:
// 1. XML tags: <grok:render type="render_inline_citation"><argument name="citation_id">1</argument></grok:render>
// 2. Text references: [web:49], [x:12], etc.
function stripGrokCitations(text: string): string {
  return text
    .replace(/<grok:render[^>]*>.*?<\/grok:render>/gs, '')
    .replace(/\s*\[(web|x):\d+\]/g, '')
    .trim();
}

// Extracts the text content from Grok's Responses API format
// The response structure is: { output: [{ type: 'message', content: [{ type: 'output_text', text: '...' }] }] }
// We need to dig through this structure to get the actual JSON response
function extractResponsesApiContent(payload: XaiResponsePayload): string {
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

export async function generateDigest(
  apiKey: string,
  traderType: TraderType,
  marketData: string
): Promise<DigestContent> {
  const systemPrompt = TRADER_TYPE_SYSTEM_PROMPTS[traderType];
  const userPrompt = buildDigestUserPrompt(marketData);

  const inputMessages = [
    { role: 'system', content: systemPrompt },
    { role: 'user', content: userPrompt },
  ];

  const response = await fetch(XAI_RESPONSES_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: MODEL,
      input: inputMessages,
      tools: [{ type: 'x_search' }, { type: 'web_search' }],
      text: {
        format: {
          type: 'json_schema',
          name: digestSchema.name,
          schema: digestSchema.schema,
        },
      },
    }),
  });

  if (!response.ok) {
    const errorBody = await response.text();
    throw new Error(`Grok API request failed (${response.status}): ${errorBody}`);
  }

  const payload = (await response.json()) as XaiResponsePayload;
  const textContent = extractResponsesApiContent(payload);

  // Parse the JSON response - structured outputs should guarantee valid JSON
  // but we wrap in try-catch for robustness
  let parsed: {
    insights: { observation: string; implication: string; type: InsightType }[];
    tokensToWatch: { symbol: string; name: string; reason: string }[];
  };
  try {
    parsed = JSON.parse(textContent);
  } catch {
    console.error('Failed to parse Grok response:', textContent);
    throw new Error('Grok returned invalid JSON response');
  }

  return {
    insights: parsed.insights.map((insight) => ({
      observation: stripGrokCitations(insight.observation),
      implication: stripGrokCitations(insight.implication),
      type: insight.type,
    })),
    tokensToWatch: parsed.tokensToWatch.map((t) => ({
      address: null, // Populated by Jupiter lookup in enrichDigestWithTokenData
      symbol: t.symbol,
      name: t.name,
      reason: stripGrokCitations(t.reason),
    })),
    generatedAt: new Date().toISOString(),
  };
}

export async function generateWatchlistDigest(
  apiKey: string,
  traderType: TraderType,
  watchlistData: string
): Promise<DigestContent> {
  const userPrompt = buildWatchlistUserPrompt(traderType, watchlistData);

  const inputMessages = [
    { role: 'system', content: watchlistSystemPrompt },
    { role: 'user', content: userPrompt },
  ];

  const response = await fetch(XAI_RESPONSES_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: MODEL,
      input: inputMessages,
      tools: [{ type: 'x_search' }, { type: 'web_search' }],
      text: {
        format: {
          type: 'json_schema',
          name: digestSchema.name,
          schema: digestSchema.schema,
        },
      },
    }),
  });

  if (!response.ok) {
    const errorBody = await response.text();
    throw new Error(`Grok API request failed (${response.status}): ${errorBody}`);
  }

  const payload = (await response.json()) as XaiResponsePayload;
  const textContent = extractResponsesApiContent(payload);

  let parsed: {
    insights: { observation: string; implication: string; type: InsightType }[];
    tokensToWatch: { symbol: string; name: string; reason: string }[];
  };
  try {
    parsed = JSON.parse(textContent);
  } catch {
    console.error('Failed to parse Grok response:', textContent);
    throw new Error('Grok returned invalid JSON response');
  }

  return {
    insights: parsed.insights.map((insight) => ({
      observation: stripGrokCitations(insight.observation),
      implication: stripGrokCitations(insight.implication),
      type: insight.type,
    })),
    tokensToWatch: parsed.tokensToWatch.map((t) => ({
      address: null, // Populated by Jupiter lookup in enrichDigestWithTokenData
      symbol: t.symbol,
      name: t.name,
      reason: stripGrokCitations(t.reason),
    })),
    generatedAt: new Date().toISOString(),
  };
}
