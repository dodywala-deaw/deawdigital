import { GoogleGenAI } from '@google/genai';
import { DEAW_SYSTEM_INSTRUCTION } from '../../shared/deawConfig.ts';
import {
  chatBuckets,
  checkRateLimit,
  getClientKey,
  isSameOriginRequest,
  jsonResponse,
  readJsonWithLimit,
  type CloudflareEnv,
  type CloudflareEventContext,
} from '../_lib/security.ts';

interface IncomingMessage {
  role: 'user' | 'assistant';
  text: string;
}

export async function onRequestPost(context: CloudflareEventContext<CloudflareEnv>): Promise<Response> {
  const { request, env } = context;

  try {
    if (!isSameOriginRequest(request)) {
      return jsonResponse({ error: 'Cross-origin requests are not allowed.' }, 403);
    }

    const clientKey = getClientKey(request);
    const limit = checkRateLimit(chatBuckets, clientKey, 20, 10 * 60 * 1000);
    if (!limit.allowed) {
      return jsonResponse(
        { error: 'Rate limit reached. Please wait a moment and try again.' },
        429,
        { 'Retry-After': String(limit.retryAfterSec) },
      );
    }

    if (!env.GEMINI_API_KEY) {
      return jsonResponse(
        {
          error: 'The assistant is currently unavailable because GEMINI_API_KEY is not configured in Cloudflare environment secrets.',
        },
        503,
      );
    }

    const parsed = await readJsonWithLimit(request);
    if (!parsed.ok) {
      return jsonResponse({ error: parsed.error }, parsed.status);
    }

    const rawMessages = parsed.data.messages;
    if (!Array.isArray(rawMessages) || rawMessages.length === 0) {
      return jsonResponse({ error: 'Please provide at least one message.' }, 400);
    }

    const sanitized: IncomingMessage[] = rawMessages
      .filter(
        (m: unknown): m is IncomingMessage =>
          typeof m === 'object' &&
          m !== null &&
          'role' in m &&
          ((m as IncomingMessage).role === 'user' || (m as IncomingMessage).role === 'assistant') &&
          'text' in m &&
          typeof (m as IncomingMessage).text === 'string' &&
          (m as IncomingMessage).text.trim().length > 0,
      )
      .slice(-16)
      .map((m) => ({
        role: m.role,
        text: m.text.trim().slice(0, 1500),
      }));

    if (sanitized.length === 0 || sanitized[sanitized.length - 1].role !== 'user') {
      return jsonResponse({ error: 'The latest message must be from the user.' }, 400);
    }

    const ai = new GoogleGenAI({
      apiKey: env.GEMINI_API_KEY,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });

    const inputSteps = sanitized.map((msg) =>
      msg.role === 'user'
        ? { type: 'user_input' as const, content: [{ type: 'text' as const, text: msg.text }] }
        : { type: 'model_output' as const, content: [{ type: 'text' as const, text: msg.text }] },
    );

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: sanitized.length === 1 ? sanitized[0].text : inputSteps,
      system_instruction: DEAW_SYSTEM_INSTRUCTION,
      generation_config: {
        thinking_level: 'low',
      },
      store: false,
    });

    const reply = interaction.output_text?.trim();
    if (!reply) {
      return jsonResponse({ error: 'The assistant returned an empty response. Please try again.' }, 502);
    }

    return jsonResponse({ reply });
  } catch (err: unknown) {
    console.error('Error in Cloudflare /api/chat:', err);
    const status =
      typeof err === 'object' && err !== null && 'status' in err && typeof (err as { status: unknown }).status === 'number'
        ? (err as { status: number }).status
        : 500;
    const rawMessage = err instanceof Error ? err.message : 'Unable to reach the assistant right now.';

    if (
      status === 403 ||
      status === 400 ||
      rawMessage.includes('API_KEY_INVALID') ||
      rawMessage.includes('PERMISSION_DENIED')
    ) {
      return jsonResponse(
        { error: 'Please check that a valid GEMINI_API_KEY is configured in your environment secrets.' },
        status === 403 ? 403 : 400,
      );
    }

    if (status === 429 || rawMessage.includes('RESOURCE_EXHAUSTED')) {
      return jsonResponse(
        { error: 'Rate limit reached. Please wait a moment and try again.' },
        429,
      );
    }

    return jsonResponse(
      { error: 'Something went wrong while generating a response. Please try again.' },
      500,
    );
  }
}
