import { ALLOWED_PACKAGE_TYPES } from '../../../shared/deawConfig.ts';
import { sendInquiryEmail } from '../../../shared/sendInquiryEmail.ts';
import { buildVerifiedWhatsAppUrl } from '../../../shared/serverContact.ts';
import {
  checkRateLimit,
  generateReferenceId,
  getClientKey,
  getSigningSecret,
  inquiryAttemptBuckets,
  inquirySuccessBuckets,
  isSameOriginRequest,
  isValidEmail,
  jsonResponse,
  readJsonWithLimit,
  sanitizeMultiline,
  sanitizeSingleLine,
  verifyChallengeToken,
  type CloudflareEnv,
  type CloudflareEventContext,
} from '../../_lib/security.ts';

export async function onRequestPost(context: CloudflareEventContext<CloudflareEnv>): Promise<Response> {
  const { request, env } = context;

  if (!isSameOriginRequest(request)) {
    return jsonResponse({ error: 'Cross-origin inquiry submissions are not allowed.' }, 403);
  }

  if (request.headers.get('x-requested-with') !== 'DEAW-Inquiry') {
    return jsonResponse(
      { error: 'Security verification header missing. Please refresh and try again.' },
      403,
    );
  }

  const clientKey = getClientKey(request);
  const attemptLimit = checkRateLimit(inquiryAttemptBuckets, clientKey, 6, 15 * 60 * 1000);
  if (!attemptLimit.allowed) {
    return jsonResponse(
      { error: 'Too many inquiry attempts. Please wait a few minutes before trying again.' },
      429,
      { 'Retry-After': String(attemptLimit.retryAfterSec) },
    );
  }

  const successLimit = checkRateLimit(inquirySuccessBuckets, clientKey, 3, 15 * 60 * 1000, false);
  if (!successLimit.allowed) {
    return jsonResponse(
      { error: 'You have already sent several inquiries recently. Please wait before sending another.' },
      429,
      { 'Retry-After': String(successLimit.retryAfterSec) },
    );
  }

  const parsed = await readJsonWithLimit(request);
  if (!parsed.ok) {
    return jsonResponse({ error: parsed.error }, parsed.status);
  }
  const body = parsed.data;

  // Hidden honeypot field — genuine visitors leave this blank.
  if (body.website !== undefined && (typeof body.website !== 'string' || body.website.trim().length > 0)) {
    return jsonResponse({ error: 'Unable to process this inquiry. Please refresh and try again.' }, 400);
  }

  const rawChallengeToken = typeof body.challengeToken === 'string' ? body.challengeToken.trim() : '';
  const rawChallengeAnswer = typeof body.challengeAnswer === 'string' ? body.challengeAnswer.trim() : '';

  if (!rawChallengeToken || !/^\d{1,3}$/.test(rawChallengeAnswer)) {
    return jsonResponse(
      {
        error: 'Please enter a valid number for the verification check.',
        code: 'CHALLENGE_INVALID',
      },
      400,
    );
  }

  const verification = await verifyChallengeToken(
    getSigningSecret(env),
    rawChallengeToken,
    String(Number(rawChallengeAnswer)),
  );
  if (!verification.ok) {
    const messages: Record<typeof verification.reason, string> = {
      invalid: 'Verification check is invalid. Please try the new question.',
      expired: 'Verification check expired. Please answer the new question.',
      too_fast: 'Please take a moment to review your inquiry before sending.',
      replayed: 'This verification check was already used. Please answer the new question.',
      wrong: 'Incorrect verification answer. Please try the new question.',
    };
    return jsonResponse(
      {
        error: messages[verification.reason],
        code: 'CHALLENGE_FAILED',
      },
      400,
    );
  }

  if (
    typeof body.name !== 'string' ||
    typeof body.email !== 'string' ||
    typeof body.message !== 'string' ||
    (body.business !== undefined && typeof body.business !== 'string') ||
    (body.packageType !== undefined && typeof body.packageType !== 'string')
  ) {
    return jsonResponse({ error: 'Invalid field values provided.' }, 400);
  }

  const name = sanitizeSingleLine(body.name);
  const email = sanitizeSingleLine(body.email);
  const business = sanitizeSingleLine(body.business ?? '');
  const requestedPackage = sanitizeSingleLine(body.packageType ?? '');
  const message = sanitizeMultiline(body.message);

  if (name.length < 2 || name.length > 120) {
    return jsonResponse({ error: 'Please enter your name (2–120 characters).' }, 400);
  }
  if (!isValidEmail(email)) {
    return jsonResponse({ error: 'Please enter a valid email address.' }, 400);
  }
  if (business.length > 140) {
    return jsonResponse({ error: 'Business name must be 140 characters or fewer.' }, 400);
  }
  if (requestedPackage && !ALLOWED_PACKAGE_TYPES.has(requestedPackage)) {
    return jsonResponse({ error: 'Please choose a valid engagement focus option.' }, 400);
  }
  if (message.length < 10 || message.length > 2000) {
    return jsonResponse(
      { error: 'Please share a brief overview of your project (10–2,000 characters).' },
      400,
    );
  }

  const linkMatches = message.match(/(?:https?:\/\/|www\.)\S+/gi);
  if (linkMatches && linkMatches.length > 5) {
    return jsonResponse({ error: 'Please limit your message to at most 5 links.' }, 400);
  }

  if (body.channel !== undefined && body.channel !== 'email' && body.channel !== 'whatsapp') {
    return jsonResponse({ error: 'Invalid inquiry channel specified.' }, 400);
  }
  const channel = body.channel === 'whatsapp' ? 'whatsapp' : 'email';

  checkRateLimit(inquirySuccessBuckets, clientKey, 3, 15 * 60 * 1000, true);

  const referenceId = generateReferenceId();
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
  const whatsappUrl = buildVerifiedWhatsAppUrl(details, env.INQUIRY_WHATSAPP_NUMBER);

  let emailSent = false;
  const recipientEmail =
    (env.INQUIRY_TO_EMAIL?.trim() && isValidEmail(env.INQUIRY_TO_EMAIL.trim())
      ? env.INQUIRY_TO_EMAIL.trim()
      : 'deawdigital@gmail.com');

  if (channel === 'email') {
    const delivery = await sendInquiryEmail(details, {
      resendApiKey: env.RESEND_API_KEY,
      toEmail: env.INQUIRY_TO_EMAIL,
      fromEmail: env.INQUIRY_FROM_EMAIL,
    });

    if (delivery.error) {
      return jsonResponse(
        {
          error: delivery.error,
          referenceId,
          recipientEmail: delivery.recipientEmail,
          whatsappUrl,
        },
        502,
      );
    }
    emailSent = delivery.sent;
  }

  const note = channel === 'whatsapp'
    ? 'Verification complete. Click Continue to WhatsApp below to send your pre-filled inquiry directly to Dody.'
    : emailSent
      ? `Your inquiry has been delivered to ${recipientEmail}.`
      : `Your inquiry passed verification and is ready to send to ${recipientEmail} (or continue via WhatsApp below). Add RESEND_API_KEY in Cloudflare Secrets to deliver emails automatically.`;

  return jsonResponse(
    {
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
    },
    201,
  );
}
