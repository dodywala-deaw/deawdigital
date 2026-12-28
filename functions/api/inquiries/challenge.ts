import {
  CHALLENGE_TTL_MS,
  challengeBuckets,
  checkRateLimit,
  getClientKey,
  getSigningSecret,
  isSameOriginRequest,
  jsonResponse,
  randomBase64Url,
  randomInt,
  signChallenge,
  type CloudflareEnv,
  type CloudflareEventContext,
} from '../../_lib/security.ts';

export async function onRequestGet(context: CloudflareEventContext<CloudflareEnv>): Promise<Response> {
  const { request, env } = context;

  if (!isSameOriginRequest(request)) {
    return jsonResponse({ error: 'Cross-origin requests are not allowed.' }, 403);
  }

  const clientKey = getClientKey(request);
  const limit = checkRateLimit(challengeBuckets, clientKey, 20, 10 * 60 * 1000);
  if (!limit.allowed) {
    return jsonResponse(
      { error: 'Too many verification requests. Please wait a few minutes and try again.' },
      429,
      { 'Retry-After': String(limit.retryAfterSec) },
    );
  }

  const useAddition = randomInt(0, 2) === 0;
  let prompt = '';
  let answer = 0;

  if (useAddition) {
    const a = randomInt(2, 13);
    const b = randomInt(1, 10);
    prompt = `What is ${a} + ${b}?`;
    answer = a + b;
  } else {
    const a = randomInt(6, 16);
    const b = randomInt(1, a);
    prompt = `What is ${a} - ${b}?`;
    answer = a - b;
  }

  const id = randomBase64Url(12);
  const iat = Date.now();
  const exp = iat + CHALLENGE_TTL_MS;
  const sig = await signChallenge(getSigningSecret(env), id, iat, exp, String(answer));

  return jsonResponse({
    prompt,
    token: `${id}.${iat}.${exp}.${sig}`,
    expiresInSeconds: Math.floor(CHALLENGE_TTL_MS / 1000),
  });
}
