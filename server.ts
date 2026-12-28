import 'dotenv/config';
import crypto from 'crypto';
import express, { type NextFunction, type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import { ALLOWED_PACKAGE_TYPES, DEAW_SYSTEM_INSTRUCTION } from './shared/deawConfig.ts';
import { sendInquiryEmail } from './shared/sendInquiryEmail.ts';
import { buildVerifiedWhatsAppUrl } from './shared/serverContact.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);
app.use(express.json({ limit: '128kb' }));

app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

app.use((err: unknown, _req: Request, res: Response, next: NextFunction) => {
  if (
    err instanceof SyntaxError &&
    typeof err === 'object' &&
    err !== null &&
    'status' in err &&
    (err as { status?: unknown }).status === 400
  ) {
    res.status(400).json({ error: 'Invalid request format.' });
    return;
  }
  next(err);
});

const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === 'production';

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

interface IncomingMessage {
  role: 'user' | 'assistant';
  text: string;
}

const INQUIRY_SIGNING_SECRET =
  process.env.INQUIRY_SIGNING_SECRET || crypto.randomBytes(32).toString('hex');

const CHALLENGE_TTL_MS = 15 * 60 * 1000;
const MIN_FILL_TIME_MS = 2000;
const MAX_CHALLENGE_CACHE_SIZE = 5000;

interface RateBucket {
  timestamps: number[];
}

const chatBuckets = new Map<string, RateBucket>();
const challengeBuckets = new Map<string, RateBucket>();
const inquiryAttemptBuckets = new Map<string, RateBucket>();
const inquirySuccessBuckets = new Map<string, RateBucket>();
const usedChallengeIds = new Map<string, number>();

function pruneExpiredChallenges(now: number): void {
  for (const [id, exp] of usedChallengeIds.entries()) {
    if (exp <= now) {
      usedChallengeIds.delete(id);
    }
  }
  if (usedChallengeIds.size > MAX_CHALLENGE_CACHE_SIZE) {
    const excess = usedChallengeIds.size - MAX_CHALLENGE_CACHE_SIZE;
    let removed = 0;
    for (const key of usedChallengeIds.keys()) {
      usedChallengeIds.delete(key);
      removed += 1;
      if (removed >= excess) break;
    }
  }
}

function getClientKey(req: Request): string {
  const ip = req.ip || req.socket.remoteAddress || 'unknown';
  return ip.slice(0, 64);
}

function checkRateLimit(
  store: Map<string, RateBucket>,
  key: string,
  limit: number,
  windowMs: number,
  record = true,
): { allowed: boolean; retryAfterSec: number } {
  const now = Date.now();
  const bucket = store.get(key) ?? { timestamps: [] };
  const recent = bucket.timestamps.filter((ts) => now - ts < windowMs);

  if (recent.length >= limit) {
    const oldest = recent[0];
    const retryAfterSec = Math.max(1, Math.ceil((windowMs - (now - oldest)) / 1000));
    store.set(key, { timestamps: recent });
    return { allowed: false, retryAfterSec };
  }

  if (record) {
    recent.push(now);
  }
  store.set(key, { timestamps: recent });

  if (store.size > MAX_CHALLENGE_CACHE_SIZE) {
    for (const [k, v] of store.entries()) {
      if (v.timestamps.every((ts) => now - ts >= windowMs)) {
        store.delete(k);
      }
    }
  }

  return { allowed: true, retryAfterSec: 0 };
}

function isSameOriginRequest(req: Request): boolean {
  const forwardedHost = req.get('x-forwarded-host')?.split(',')[0]?.trim().toLowerCase();
  const host = req.get('host')?.trim().toLowerCase();
  const allowedHosts = new Set([forwardedHost, host].filter(Boolean) as string[]);
  if (allowedHosts.size === 0) return false;

  const origin = req.get('origin');
  if (origin) {
    try {
      const originHost = new URL(origin).host.toLowerCase();
      return allowedHosts.has(originHost);
    } catch {
      return false;
    }
  }

  const referer = req.get('referer');
  if (referer) {
    try {
      const refererHost = new URL(referer).host.toLowerCase();
      return allowedHosts.has(refererHost);
    } catch {
      return false;
    }
  }

  return true;
}

function sanitizeSingleLine(value: string): string {
  return value.replace(/[\u0000-\u001F\u007F]/g, '').replace(/\s+/g, ' ').trim();
}

function sanitizeMultiline(value: string): string {
  return value
    .replace(/\r\n/g, '\n')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .trim();
}

function isValidEmail(email: string): boolean {
  if (email.length < 5 || email.length > 160) return false;
  if (/[\s\r\n]/.test(email)) return false;
  const parts = email.split('@');
  if (parts.length !== 2) return false;
  const [local, domain] = parts;
  if (!local || local.length > 64 || !domain || domain.length > 253) return false;
  if (!domain.includes('.') || domain.startsWith('.') || domain.endsWith('.') || domain.includes('..')) {
    return false;
  }
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);
}

function signChallenge(id: string, iat: number, exp: number, answer: string): string {
  return crypto
    .createHmac('sha256', INQUIRY_SIGNING_SECRET)
    .update(`${id}.${iat}.${exp}.${answer}`)
    .digest('base64url');
}

function verifyChallengeToken(
  token: string,
  answer: string,
): { ok: true } | { ok: false; reason: 'invalid' | 'expired' | 'too_fast' | 'replayed' | 'wrong' } {
  const parts = token.split('.');
  if (parts.length !== 4) return { ok: false, reason: 'invalid' };
  const [id, iatStr, expStr, providedSig] = parts;
  if (!/^[A-Za-z0-9_-]{12,40}$/.test(id) || !/^\d{10,16}$/.test(iatStr) || !/^\d{10,16}$/.test(expStr)) {
    return { ok: false, reason: 'invalid' };
  }

  const iat = Number(iatStr);
  const exp = Number(expStr);
  const now = Date.now();
  pruneExpiredChallenges(now);

  if (!Number.isFinite(iat) || !Number.isFinite(exp) || exp <= iat || exp - iat > CHALLENGE_TTL_MS + 1000) {
    return { ok: false, reason: 'invalid' };
  }
  if (now > exp) {
    return { ok: false, reason: 'expired' };
  }
  if (usedChallengeIds.has(id)) {
    return { ok: false, reason: 'replayed' };
  }
  if (now - iat < MIN_FILL_TIME_MS) {
    return { ok: false, reason: 'too_fast' };
  }

  const expectedSig = signChallenge(id, iat, exp, answer);
  const providedBuf = Buffer.from(providedSig);
  const expectedBuf = Buffer.from(expectedSig);
  if (providedBuf.length !== expectedBuf.length) {
    usedChallengeIds.set(id, exp);
    return { ok: false, reason: 'wrong' };
  }
  if (!crypto.timingSafeEqual(providedBuf, expectedBuf)) {
    usedChallengeIds.set(id, exp);
    return { ok: false, reason: 'wrong' };
  }

  usedChallengeIds.set(id, exp);
  return { ok: true };
}

app.post('/api/chat', async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  try {
    if (!isSameOriginRequest(req)) {
      res.status(403).json({ error: 'Cross-origin requests are not allowed.' });
      return;
    }

    const clientKey = getClientKey(req);
    const limit = checkRateLimit(chatBuckets, clientKey, 20, 10 * 60 * 1000);
    if (!limit.allowed) {
      res.setHeader('Retry-After', String(limit.retryAfterSec));
      res.status(429).json({
        error: 'Rate limit reached. Please wait a moment and try again.',
      });
      return;
    }

    if (!process.env.GEMINI_API_KEY) {
      res.status(503).json({
        error: 'The assistant is currently unavailable because GEMINI_API_KEY is not configured in Settings > Secrets.',
      });
      return;
    }

    const rawMessages = req.body?.messages;
    if (!Array.isArray(rawMessages) || rawMessages.length === 0) {
      res.status(400).json({ error: 'Please provide at least one message.' });
      return;
    }

    const sanitized: IncomingMessage[] = rawMessages
      .filter(
        (m: unknown): m is IncomingMessage =>
          typeof m === 'object' &&
          m !== null &&
          ('role' in m && ((m as IncomingMessage).role === 'user' || (m as IncomingMessage).role === 'assistant')) &&
          ('text' in m && typeof (m as IncomingMessage).text === 'string' && (m as IncomingMessage).text.trim().length > 0),
      )
      .slice(-16)
      .map((m) => ({
        role: m.role,
        text: m.text.trim().slice(0, 1500),
      }));

    if (sanitized.length === 0 || sanitized[sanitized.length - 1].role !== 'user') {
      res.status(400).json({ error: 'The latest message must be from the user.' });
      return;
    }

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
      res.status(502).json({ error: 'The assistant returned an empty response. Please try again.' });
      return;
    }

    res.json({ reply });
  } catch (err: unknown) {
    console.error('Error in /api/chat:', err);
    const status =
      typeof err === 'object' && err !== null && 'status' in err && typeof (err as { status: unknown }).status === 'number'
        ? (err as { status: number }).status
        : 500;
    const rawMessage = err instanceof Error ? err.message : 'Unable to reach the assistant right now.';

    if (status === 403 || status === 400 || rawMessage.includes('API_KEY_INVALID') || rawMessage.includes('PERMISSION_DENIED')) {
      res.status(status === 403 ? 403 : 400).json({
        error: 'Please check that a valid GEMINI_API_KEY is configured in Settings > Secrets.',
      });
      return;
    }

    if (status === 429 || rawMessage.includes('RESOURCE_EXHAUSTED')) {
      res.status(429).json({
        error: 'Rate limit reached. Please wait a moment and try again.',
      });
      return;
    }

    res.status(500).json({ error: 'Something went wrong while generating a response. Please try again.' });
  }
});

app.get('/api/inquiries/challenge', (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (!isSameOriginRequest(req)) {
    res.status(403).json({ error: 'Cross-origin requests are not allowed.' });
    return;
  }

  const clientKey = getClientKey(req);
  const limit = checkRateLimit(challengeBuckets, clientKey, 20, 10 * 60 * 1000);
  if (!limit.allowed) {
    res.setHeader('Retry-After', String(limit.retryAfterSec));
    res.status(429).json({
      error: 'Too many verification requests. Please wait a few minutes and try again.',
    });
    return;
  }

  const useAddition = crypto.randomInt(0, 2) === 0;
  let prompt = '';
  let answer = 0;

  if (useAddition) {
    const a = crypto.randomInt(2, 13);
    const b = crypto.randomInt(1, 10);
    prompt = `What is ${a} + ${b}?`;
    answer = a + b;
  } else {
    const a = crypto.randomInt(6, 16);
    const b = crypto.randomInt(1, a);
    prompt = `What is ${a} - ${b}?`;
    answer = a - b;
  }

  const id = crypto.randomBytes(12).toString('base64url');
  const iat = Date.now();
  const exp = iat + CHALLENGE_TTL_MS;
  const sig = signChallenge(id, iat, exp, String(answer));

  res.json({
    prompt,
    token: `${id}.${iat}.${exp}.${sig}`,
    expiresInSeconds: Math.floor(CHALLENGE_TTL_MS / 1000),
  });
});

app.post('/api/inquiries', async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');

  if (!isSameOriginRequest(req)) {
    res.status(403).json({ error: 'Cross-origin inquiry submissions are not allowed.' });
    return;
  }

  if (req.get('x-requested-with') !== 'DEAW-Inquiry') {
    res.status(403).json({ error: 'Security verification header missing. Please refresh and try again.' });
    return;
  }

  const clientKey = getClientKey(req);
  const attemptLimit = checkRateLimit(inquiryAttemptBuckets, clientKey, 6, 15 * 60 * 1000);
  if (!attemptLimit.allowed) {
    res.setHeader('Retry-After', String(attemptLimit.retryAfterSec));
    res.status(429).json({
      error: 'Too many inquiry attempts. Please wait a few minutes before trying again.',
    });
    return;
  }

  const successLimit = checkRateLimit(inquirySuccessBuckets, clientKey, 3, 15 * 60 * 1000, false);
  if (!successLimit.allowed) {
    res.setHeader('Retry-After', String(successLimit.retryAfterSec));
    res.status(429).json({
      error: 'You have already sent several inquiries recently. Please wait before sending another.',
    });
    return;
  }

  const body = req.body;
  if (typeof body !== 'object' || body === null) {
    res.status(400).json({ error: 'Invalid inquiry payload.' });
    return;
  }

  // Hidden honeypot field — genuine visitors leave this blank.
  if (body.website !== undefined && (typeof body.website !== 'string' || body.website.trim().length > 0)) {
    res.status(400).json({ error: 'Unable to process this inquiry. Please refresh and try again.' });
    return;
  }

  const rawChallengeToken = typeof body.challengeToken === 'string' ? body.challengeToken.trim() : '';
  const rawChallengeAnswer = typeof body.challengeAnswer === 'string' ? body.challengeAnswer.trim() : '';

  if (!rawChallengeToken || !/^\d{1,3}$/.test(rawChallengeAnswer)) {
    res.status(400).json({
      error: 'Please enter a valid number for the verification check.',
      code: 'CHALLENGE_INVALID',
    });
    return;
  }

  const verification = verifyChallengeToken(rawChallengeToken, String(Number(rawChallengeAnswer)));
  if (!verification.ok) {
    const messages: Record<typeof verification.reason, string> = {
      invalid: 'Verification check is invalid. Please try the new question.',
      expired: 'Verification check expired. Please answer the new question.',
      too_fast: 'Please take a moment to review your inquiry before sending.',
      replayed: 'This verification check was already used. Please answer the new question.',
      wrong: 'Incorrect verification answer. Please try the new question.',
    };
    res.status(400).json({
      error: messages[verification.reason],
      code: 'CHALLENGE_FAILED',
    });
    return;
  }

  if (
    typeof body.name !== 'string' ||
    typeof body.email !== 'string' ||
    typeof body.message !== 'string' ||
    (body.business !== undefined && typeof body.business !== 'string') ||
    (body.packageType !== undefined && typeof body.packageType !== 'string')
  ) {
    res.status(400).json({ error: 'Invalid field values provided.' });
    return;
  }

  const name = sanitizeSingleLine(body.name);
  const email = sanitizeSingleLine(body.email);
  const business = sanitizeSingleLine(body.business ?? '');
  const requestedPackage = sanitizeSingleLine(body.packageType ?? '');
  const message = sanitizeMultiline(body.message);

  if (name.length < 2 || name.length > 120) {
    res.status(400).json({ error: 'Please enter your name (2–120 characters).' });
    return;
  }
  if (!isValidEmail(email)) {
    res.status(400).json({ error: 'Please enter a valid email address.' });
    return;
  }
  if (business.length > 140) {
    res.status(400).json({ error: 'Business name must be 140 characters or fewer.' });
    return;
  }
  if (requestedPackage && !ALLOWED_PACKAGE_TYPES.has(requestedPackage)) {
    res.status(400).json({ error: 'Please choose a valid engagement focus option.' });
    return;
  }
  if (message.length < 10 || message.length > 2000) {
    res.status(400).json({
      error: 'Please share a brief overview of your project (10–2,000 characters).',
    });
    return;
  }

  const linkMatches = message.match(/(?:https?:\/\/|www\.)\S+/gi);
  if (linkMatches && linkMatches.length > 5) {
    res.status(400).json({
      error: 'Please limit your message to at most 5 links.',
    });
    return;
  }

  if (body.channel !== undefined && body.channel !== 'email' && body.channel !== 'whatsapp') {
    res.status(400).json({ error: 'Invalid inquiry channel specified.' });
    return;
  }
  const channel = body.channel === 'whatsapp' ? 'whatsapp' : 'email';

  checkRateLimit(inquirySuccessBuckets, clientKey, 3, 15 * 60 * 1000, true);

  const referenceId = `DEAW-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
  const receivedAt = new Date().toISOString();
  const packageType = requestedPackage || 'General Inquiry';
  const details = {
    referenceId,
    receivedAt,
    name,
    email,
    business,
    packageType,
    message,
  };
  const whatsappUrl = buildVerifiedWhatsAppUrl(details, process.env.INQUIRY_WHATSAPP_NUMBER);

  let emailSent = false;
  const recipientEmail =
    (process.env.INQUIRY_TO_EMAIL?.trim() && isValidEmail(process.env.INQUIRY_TO_EMAIL.trim())
      ? process.env.INQUIRY_TO_EMAIL.trim()
      : 'deawdigital@gmail.com');

  if (channel === 'email') {
    const delivery = await sendInquiryEmail(details, {
      resendApiKey: process.env.RESEND_API_KEY,
      toEmail: process.env.INQUIRY_TO_EMAIL,
      fromEmail: process.env.INQUIRY_FROM_EMAIL,
    });

    if (delivery.error) {
      res.status(502).json({
        error: delivery.error,
        referenceId,
        recipientEmail: delivery.recipientEmail,
        whatsappUrl,
      });
      return;
    }
    emailSent = delivery.sent;
  }

  const note = channel === 'whatsapp'
    ? 'Verification complete. Click Continue to WhatsApp below to send your pre-filled inquiry directly to Dody.'
    : emailSent
      ? `Your inquiry has been delivered to ${recipientEmail}.`
      : `Your inquiry passed verification and is ready to send to ${recipientEmail} (or continue via WhatsApp below). Add RESEND_API_KEY in Secrets to deliver emails automatically.`;

  res.status(201).json({
    referenceId,
    receivedAt,
    channel,
    emailSent,
    recipientEmail,
    whatsappUrl,
    summary: {
      name,
      email,
      business,
      packageType,
      message,
    },
    note,
  });
});

async function startServer() {
  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      const indexHtml = path.join(distPath, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`DEAW server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
