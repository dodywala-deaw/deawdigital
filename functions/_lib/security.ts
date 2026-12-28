export interface CloudflareEnv {
  GEMINI_API_KEY?: string;
  INQUIRY_SIGNING_SECRET?: string;
  RESEND_API_KEY?: string;
  INQUIRY_TO_EMAIL?: string;
  INQUIRY_FROM_EMAIL?: string;
  INQUIRY_WHATSAPP_NUMBER?: string;
}

export interface CloudflareEventContext<Env = CloudflareEnv> {
  request: Request;
  env: Env;
}

export const CHALLENGE_TTL_MS = 15 * 60 * 1000;
export const MIN_FILL_TIME_MS = 2000;
export const MAX_BODY_BYTES = 128 * 1024;
const MAX_CACHE_SIZE = 5000;

interface RateBucket {
  timestamps: number[];
}

export const challengeBuckets = new Map<string, RateBucket>();
export const inquiryAttemptBuckets = new Map<string, RateBucket>();
export const inquirySuccessBuckets = new Map<string, RateBucket>();
export const chatBuckets = new Map<string, RateBucket>();
const usedChallengeIds = new Map<string, number>();

let ephemeralSecret: string | null = null;
const textEncoder = new TextEncoder();

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

export function randomBase64Url(byteLength: number): string {
  const bytes = new Uint8Array(byteLength);
  crypto.getRandomValues(bytes);
  return bytesToBase64Url(bytes);
}

export function randomInt(min: number, maxExclusive: number): number {
  const range = maxExclusive - min;
  if (range <= 0) return min;
  const maxUnbiased = Math.floor(0x100000000 / range) * range;
  const buf = new Uint32Array(1);
  let value = 0;
  do {
    crypto.getRandomValues(buf);
    value = buf[0];
  } while (value >= maxUnbiased);
  return min + (value % range);
}

export function generateReferenceId(): string {
  const bytes = new Uint8Array(4);
  crypto.getRandomValues(bytes);
  return `DEAW-${bytesToHex(bytes).toUpperCase()}`;
}

export function getSigningSecret(env: CloudflareEnv): string {
  if (env.INQUIRY_SIGNING_SECRET && env.INQUIRY_SIGNING_SECRET.trim().length > 0) {
    return env.INQUIRY_SIGNING_SECRET;
  }
  if (!ephemeralSecret) {
    const bytes = new Uint8Array(32);
    crypto.getRandomValues(bytes);
    ephemeralSecret = bytesToHex(bytes);
  }
  return ephemeralSecret;
}

export function jsonResponse(
  body: unknown,
  status = 200,
  extraHeaders: Record<string, string> = {},
): Response {
  const headers = new Headers({
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    ...extraHeaders,
  });
  return new Response(JSON.stringify(body), { status, headers });
}

export function getClientKey(request: Request): string {
  const cfIp = request.headers.get('cf-connecting-ip')?.trim();
  if (cfIp) return cfIp.slice(0, 64);
  const forwarded = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim();
  if (forwarded) return forwarded.slice(0, 64);
  return 'unknown';
}

export function isSameOriginRequest(request: Request): boolean {
  const allowedHosts = new Set<string>();
  const forwardedHost = request.headers.get('x-forwarded-host')?.split(',')[0]?.trim().toLowerCase();
  const host = request.headers.get('host')?.trim().toLowerCase();
  if (forwardedHost) allowedHosts.add(forwardedHost);
  if (host) allowedHosts.add(host);
  try {
    allowedHosts.add(new URL(request.url).host.toLowerCase());
  } catch {
    // Ignore malformed request URL
  }
  if (allowedHosts.size === 0) return false;

  const origin = request.headers.get('origin');
  if (origin) {
    try {
      return allowedHosts.has(new URL(origin).host.toLowerCase());
    } catch {
      return false;
    }
  }

  const referer = request.headers.get('referer');
  if (referer) {
    try {
      return allowedHosts.has(new URL(referer).host.toLowerCase());
    } catch {
      return false;
    }
  }

  return true;
}

export function checkRateLimit(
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

  if (store.size > MAX_CACHE_SIZE) {
    for (const [k, v] of store.entries()) {
      if (v.timestamps.every((ts) => now - ts >= windowMs)) {
        store.delete(k);
      }
    }
  }

  return { allowed: true, retryAfterSec: 0 };
}

export async function readJsonWithLimit(
  request: Request,
  maxBytes = MAX_BODY_BYTES,
): Promise<{ ok: true; data: Record<string, unknown> } | { ok: false; status: number; error: string }> {
  const contentLength = request.headers.get('content-length');
  if (contentLength && Number(contentLength) > maxBytes) {
    return { ok: false, status: 413, error: 'Request payload is too large.' };
  }

  let raw = '';
  try {
    raw = await request.text();
  } catch {
    return { ok: false, status: 400, error: 'Unable to read request body.' };
  }

  if (textEncoder.encode(raw).length > maxBytes) {
    return { ok: false, status: 413, error: 'Request payload is too large.' };
  }

  try {
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
      return { ok: false, status: 400, error: 'Invalid request format.' };
    }
    return { ok: true, data: parsed as Record<string, unknown> };
  } catch {
    return { ok: false, status: 400, error: 'Invalid request format.' };
  }
}

export function sanitizeSingleLine(value: string): string {
  return value.replace(/[\u0000-\u001F\u007F]/g, '').replace(/\s+/g, ' ').trim();
}

export function sanitizeMultiline(value: string): string {
  return value
    .replace(/\r\n/g, '\n')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .trim();
}

export function isValidEmail(email: string): boolean {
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

function timingSafeEqualStrings(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

function pruneExpiredChallenges(now: number): void {
  for (const [id, exp] of usedChallengeIds.entries()) {
    if (exp <= now) {
      usedChallengeIds.delete(id);
    }
  }
  if (usedChallengeIds.size > MAX_CACHE_SIZE) {
    const excess = usedChallengeIds.size - MAX_CACHE_SIZE;
    let removed = 0;
    for (const key of usedChallengeIds.keys()) {
      usedChallengeIds.delete(key);
      removed += 1;
      if (removed >= excess) break;
    }
  }
}

export async function signChallenge(
  secret: string,
  id: string,
  iat: number,
  exp: number,
  answer: string,
): Promise<string> {
  const key = await crypto.subtle.importKey(
    'raw',
    textEncoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const sig = await crypto.subtle.sign('HMAC', key, textEncoder.encode(`${id}.${iat}.${exp}.${answer}`));
  return bytesToBase64Url(new Uint8Array(sig));
}

export async function verifyChallengeToken(
  secret: string,
  token: string,
  answer: string,
): Promise<{ ok: true } | { ok: false; reason: 'invalid' | 'expired' | 'too_fast' | 'replayed' | 'wrong' }> {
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

  const expectedSig = await signChallenge(secret, id, iat, exp, answer);
  usedChallengeIds.set(id, exp);

  if (!timingSafeEqualStrings(providedSig, expectedSig)) {
    return { ok: false, reason: 'wrong' };
  }
  return { ok: true };
}
