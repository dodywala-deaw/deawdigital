import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { ArrowUpRight, Check, CheckCircle2, Copy, Mail, MessageCircle, MessageSquare, RefreshCw, ShieldCheck } from 'lucide-react';
import {
  INQUIRY_RECIPIENT_EMAIL,
  buildGmailComposeUrl,
  buildInquiryMailtoUrl,
  buildInquiryPlainText,
} from '../../shared/deawConfig';

export type InquiryChannel = 'email' | 'whatsapp';

export interface InquiryReceipt {
  referenceId: string;
  receivedAt: string;
  channel: InquiryChannel;
  emailSent: boolean;
  recipientEmail: string;
  whatsappUrl: string;
  summary: {
    name: string;
    email: string;
    business: string;
    packageType: string;
    message: string;
  };
  note: string;
}

interface ContactSectionProps {
  selectedPackage: string;
  prefilledNote: string;
  onOpenChat: () => void;
}

const PACKAGE_OPTIONS = [
  'Landing Page',
  'Business Website',
  'AI-Enhanced Website',
  'Workflow & Automation',
  'General Inquiry',
];

interface VerificationChallenge {
  prompt: string;
  token: string;
}

const MAX_NAME_LENGTH = 120;
const MAX_EMAIL_LENGTH = 160;
const MAX_BUSINESS_LENGTH = 140;
const MAX_MESSAGE_LENGTH = 2000;

function isValidEmail(email: string): boolean {
  if (email.length < 5 || email.length > MAX_EMAIL_LENGTH || /[\s\r\n]/.test(email)) return false;
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);
}

export function ContactSection({
  selectedPackage,
  prefilledNote,
  onOpenChat,
}: ContactSectionProps) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [business, setBusiness] = useState('');
  const [packageType, setPackageType] = useState(selectedPackage || 'Business Website');
  const [message, setMessage] = useState('');

  const [website, setWebsite] = useState('');
  const [challenge, setChallenge] = useState<VerificationChallenge | null>(null);
  const [challengeAnswer, setChallengeAnswer] = useState('');
  const [challengeLoading, setChallengeLoading] = useState(false);

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState('');
  const [submittingChannel, setSubmittingChannel] = useState<InquiryChannel | null>(null);
  const [receipt, setReceipt] = useState<InquiryReceipt | null>(null);
  const [copied, setCopied] = useState(false);
  const [returningHome, setReturningHome] = useState(false);
  const redirectTimerRef = useRef<number | null>(null);
  const submitting = submittingChannel !== null;

  const refreshAndGoHome = useCallback(() => {
    const homeUrl = `${window.location.pathname}${window.location.search}`;
    if (window.location.hash) {
      window.history.replaceState(null, '', homeUrl);
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
    window.location.reload();
  }, []);

  const scheduleReturnHome = useCallback(
    (delayMs: number) => {
      if (redirectTimerRef.current !== null) {
        window.clearTimeout(redirectTimerRef.current);
      }
      setReturningHome(true);
      redirectTimerRef.current = window.setTimeout(() => {
        refreshAndGoHome();
      }, delayMs);
    },
    [refreshAndGoHome],
  );

  useEffect(() => {
    return () => {
      if (redirectTimerRef.current !== null) {
        window.clearTimeout(redirectTimerRef.current);
      }
    };
  }, []);

  const loadChallenge = useCallback(async () => {
    setChallengeLoading(true);
    try {
      const response = await fetch('/api/inquiries/challenge', {
        method: 'GET',
        cache: 'no-store',
        headers: { 'X-Requested-With': 'DEAW-Inquiry' },
      });
      if (!response.ok) {
        const data = await response.json().catch(() => null);
        setChallenge(null);
        setSubmitError(data?.error || 'Could not load the verification check. Please refresh.');
        return;
      }
      const data = (await response.json()) as VerificationChallenge;
      if (data?.prompt && data?.token) {
        setChallenge({ prompt: data.prompt, token: data.token });
        setChallengeAnswer('');
      }
    } catch {
      setChallenge(null);
      setSubmitError('Unable to load verification check right now. Please try again.');
    } finally {
      setChallengeLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadChallenge();
  }, [loadChallenge]);

  useEffect(() => {
    if (selectedPackage && PACKAGE_OPTIONS.includes(selectedPackage)) {
      setPackageType(selectedPackage);
      setReceipt(null);
    }
  }, [selectedPackage]);

  useEffect(() => {
    if (prefilledNote) {
      setMessage(prefilledNote);
      setReceipt(null);
    }
  }, [prefilledNote]);

  function validate(): boolean {
    const next: Record<string, string> = {};
    const trimmedName = name.trim();
    const trimmedEmail = email.trim();
    const trimmedBusiness = business.trim();
    const trimmedMessage = message.trim();

    if (trimmedName.length < 2 || trimmedName.length > MAX_NAME_LENGTH) {
      next.name = 'Please enter your name.';
    }
    if (!isValidEmail(trimmedEmail)) {
      next.email = 'Please enter a valid email address.';
    }
    if (trimmedBusiness.length > MAX_BUSINESS_LENGTH) {
      next.business = 'Business name must be 140 characters or fewer.';
    }
    if (trimmedMessage.length < 10) {
      next.message = 'Please share a few details about your project (at least 10 characters).';
    } else if (trimmedMessage.length > MAX_MESSAGE_LENGTH) {
      next.message = 'Please keep your project details under 2,000 characters.';
    }
    if (!challenge || !/^\d{1,3}$/.test(challengeAnswer.trim())) {
      next.challenge = 'Please solve the quick verification check.';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function submitInquiry(channel: InquiryChannel) {
    setSubmitError('');
    if (!validate() || !challenge) return;

    setSubmittingChannel(channel);
    try {
      const response = await fetch('/api/inquiries', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'DEAW-Inquiry',
        },
        body: JSON.stringify({
          channel,
          name: name.trim(),
          email: email.trim(),
          business: business.trim(),
          packageType,
          message: message.trim(),
          website,
          challengeToken: challenge.token,
          challengeAnswer: challengeAnswer.trim(),
        }),
      });

      const data = await response.json().catch(() => null);
      if (!response.ok) {
        setSubmitError(data?.error || 'Could not submit your inquiry. Please try again.');
        if (data?.code === 'CHALLENGE_FAILED' || data?.code === 'CHALLENGE_INVALID') {
          void loadChallenge();
        }
        return;
      }

      const confirmed = data as InquiryReceipt;
      setReceipt(confirmed);
      setName('');
      setEmail('');
      setBusiness('');
      setMessage('');
      setWebsite('');
      setChallengeAnswer('');
      setErrors({});
      if (confirmed.emailSent) {
        scheduleReturnHome(1500);
      } else {
        void loadChallenge();
      }
    } catch {
      setSubmitError('Network error while sending your inquiry. Please try again.');
    } finally {
      setSubmittingChannel(null);
    }
  }

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    void submitInquiry('email');
  }

  return (
    <section
      id="contact"
      className="mx-auto max-w-[1160px] scroll-mt-20 px-6 py-20 md:px-8 md:py-24"
    >
      <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:gap-16">
        <div className="lg:col-span-5">
          <p className="text-[13px] font-medium text-cyan-text">Get In Touch</p>
          <h2 className="mt-3 font-display text-[clamp(2rem,3.6vw,2.75rem)] font-bold leading-[1.12] tracking-[-0.03em] text-ink text-balance">
            Have an idea? Let&apos;s make it happen.
          </h2>
          <p className="mt-5 max-w-[46ch] text-[15px] leading-[1.7] text-ink-muted md:text-[16px]">
            Tell me about your business and what you would like to build. Let&apos;s explore how
            web development, AI integration, and smarter workflows can help.
          </p>

          <div className="mt-10 space-y-4 border-t border-line pt-6">
            <div className="text-[14px]">
              <p className="font-medium text-ink">What happens next</p>
              <p className="mt-1 text-ink-muted">
                Share your goals and scope here, and I&apos;ll prepare a custom recommendation
                tailored to your timeline and budget.
              </p>
            </div>
            <div className="flex flex-col gap-3">
              <a
                href={`mailto:${INQUIRY_RECIPIENT_EMAIL}`}
                className="inline-flex w-fit items-center gap-2 text-[14px] font-medium text-ink transition-colors duration-150 hover:text-cyan-text"
              >
                <Mail className="h-4 w-4 text-cyan-accent" aria-hidden="true" />
                <span>{INQUIRY_RECIPIENT_EMAIL}</span>
              </a>
              <p className="inline-flex w-fit items-center gap-2 text-[14px] text-ink-muted">
                <MessageCircle className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                <span>WhatsApp option unlocked after verification</span>
              </p>
              <button
                type="button"
                onClick={onOpenChat}
                className="inline-flex w-fit items-center gap-2 text-[14px] font-medium text-cyan-text underline decoration-cyan-accent/45 underline-offset-4 transition-colors duration-150 hover:text-ink hover:decoration-cyan-accent cursor-pointer"
              >
                <MessageSquare className="h-4 w-4 text-cyan-accent" aria-hidden="true" />
                <span>Have a quick question first? Ask the assistant</span>
              </button>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7">
          {receipt ? (
            <div
              className="rounded-xl border border-cyan-accent/50 bg-band p-7 sm:p-9"
              role="status"
            >
              <div className="flex items-start gap-3">
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-cyan-text" aria-hidden="true" />
                <div>
                  <h3 className="font-display text-[22px] font-semibold tracking-[-0.02em] text-ink">
                    {receipt.channel === 'whatsapp'
                      ? 'Inquiry verified for WhatsApp'
                      : receipt.emailSent
                        ? 'Inquiry sent'
                        : 'Inquiry verified & ready to send'}
                  </h3>
                  <p className="mt-1 text-[13px] font-mono text-cyan-text tabular-nums">
                    Reference: {receipt.referenceId}
                  </p>
                </div>
              </div>

              <dl className="mt-6 space-y-3 border-t border-line pt-5 text-[14px]">
                <div className="flex flex-col gap-0.5 sm:flex-row sm:justify-between sm:gap-4">
                  <dt className="text-ink-subtle">To</dt>
                  <dd className="font-medium text-ink">
                    {receipt.recipientEmail || INQUIRY_RECIPIENT_EMAIL}
                  </dd>
                </div>
                <div className="flex flex-col gap-0.5 sm:flex-row sm:justify-between sm:gap-4">
                  <dt className="text-ink-subtle">Name</dt>
                  <dd className="font-medium text-ink">{receipt.summary.name}</dd>
                </div>
                <div className="flex flex-col gap-0.5 sm:flex-row sm:justify-between sm:gap-4">
                  <dt className="text-ink-subtle">Email</dt>
                  <dd className="font-medium text-ink">{receipt.summary.email}</dd>
                </div>
                {receipt.summary.business && (
                  <div className="flex flex-col gap-0.5 sm:flex-row sm:justify-between sm:gap-4">
                    <dt className="text-ink-subtle">Business</dt>
                    <dd className="font-medium text-ink">{receipt.summary.business}</dd>
                  </div>
                )}
                <div className="flex flex-col gap-0.5 sm:flex-row sm:justify-between sm:gap-4">
                  <dt className="text-ink-subtle">Focus</dt>
                  <dd className="font-medium text-ink">{receipt.summary.packageType}</dd>
                </div>
                <div className="pt-2">
                  <dt className="text-ink-subtle">Project notes</dt>
                  <dd className="mt-1 text-ink-muted leading-[1.6]">{receipt.summary.message}</dd>
                </div>
              </dl>

              <p className="mt-6 border-t border-line pt-4 text-[13px] text-ink-subtle">
                {receipt.note}
                {returningHome && (
                  <span className="ml-1.5 font-medium text-cyan-text">
                    Refreshing and returning to home...
                  </span>
                )}
              </p>

              <div className="mt-6 flex flex-wrap items-center gap-3">
                {(() => {
                  const details = {
                    referenceId: receipt.referenceId,
                    receivedAt: receipt.receivedAt,
                    ...receipt.summary,
                  };
                  const targetEmail = receipt.recipientEmail || INQUIRY_RECIPIENT_EMAIL;
                  const safeWhatsAppUrl =
                    typeof receipt.whatsappUrl === 'string' &&
                    receipt.whatsappUrl.startsWith('https://wa.me/')
                      ? receipt.whatsappUrl
                      : '';
                  const isWhatsAppPrimary = receipt.channel === 'whatsapp';

                  return (
                    <>
                      {safeWhatsAppUrl && isWhatsAppPrimary && (
                        <a
                          href={safeWhatsAppUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={() => scheduleReturnHome(600)}
                          className="inline-flex items-center gap-2 rounded-md bg-emerald-600 px-5 py-2.5 text-[13px] font-medium text-white transition-colors duration-150 hover:bg-emerald-700"
                        >
                          <MessageCircle className="h-4 w-4" aria-hidden="true" />
                          <span>Continue to WhatsApp</span>
                          <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </a>
                      )}
                      {!receipt.emailSent && !isWhatsAppPrimary && (
                        <a
                          href={buildGmailComposeUrl(details, targetEmail)}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={() => scheduleReturnHome(600)}
                          className="inline-flex items-center gap-2 rounded-md bg-crimson px-5 py-2.5 text-[13px] font-medium text-white transition-colors duration-150 hover:bg-crimson-hover"
                        >
                          <Mail className="h-4 w-4" aria-hidden="true" />
                          <span>Open in Gmail</span>
                          <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </a>
                      )}
                      {safeWhatsAppUrl && !isWhatsAppPrimary && (
                        <a
                          href={safeWhatsAppUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={() => scheduleReturnHome(600)}
                          className="inline-flex items-center gap-2 rounded-md border border-emerald-600/40 bg-emerald-50 px-4 py-2.5 text-[13px] font-medium text-emerald-800 transition-colors duration-150 hover:border-emerald-600 hover:bg-emerald-100"
                        >
                          <MessageCircle className="h-4 w-4" aria-hidden="true" />
                          <span>Also send via WhatsApp</span>
                          <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </a>
                      )}
                      {!receipt.emailSent && isWhatsAppPrimary && (
                        <a
                          href={buildGmailComposeUrl(details, targetEmail)}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={() => scheduleReturnHome(600)}
                          className="inline-flex items-center gap-2 rounded-md border border-line-strong bg-white px-4 py-2.5 text-[13px] font-medium text-ink transition-colors duration-150 hover:border-cyan-accent/60 hover:text-cyan-text"
                        >
                          <Mail className="h-4 w-4" aria-hidden="true" />
                          <span>Open in Gmail</span>
                        </a>
                      )}
                      {!receipt.emailSent && (
                        <>
                          <a
                            href={buildInquiryMailtoUrl(details, targetEmail)}
                            onClick={() => scheduleReturnHome(800)}
                            className="inline-flex items-center gap-2 rounded-md border border-line-strong bg-white px-4 py-2.5 text-[13px] font-medium text-ink transition-colors duration-150 hover:border-cyan-accent/60 hover:text-cyan-text"
                          >
                            <span>Email App</span>
                          </a>
                          <button
                            type="button"
                            onClick={async () => {
                              try {
                                await navigator.clipboard.writeText(buildInquiryPlainText(details));
                                setCopied(true);
                                window.setTimeout(() => setCopied(false), 2000);
                              } catch {
                                // Ignore clipboard denial
                              }
                            }}
                            className="inline-flex items-center gap-1.5 rounded-md border border-line-strong bg-white px-4 py-2.5 text-[13px] font-medium text-ink transition-colors duration-150 hover:border-cyan-accent/60 hover:text-cyan-text cursor-pointer"
                          >
                            {copied ? (
                              <>
                                <Check className="h-3.5 w-3.5 text-cyan-text" aria-hidden="true" />
                                <span>Copied</span>
                              </>
                            ) : (
                              <>
                                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>Copy details</span>
                              </>
                            )}
                          </button>
                        </>
                      )}
                    </>
                  );
                })()}
                <button
                  type="button"
                  onClick={refreshAndGoHome}
                  className="inline-flex items-center rounded-md border border-line-strong bg-band px-5 py-2.5 text-[13px] font-medium text-ink transition-colors duration-150 hover:border-cyan-accent/50 hover:text-cyan-text cursor-pointer"
                >
                  Done · Back to Home
                </button>
              </div>
            </div>
          ) : (
            <form
              onSubmit={handleSubmit}
              noValidate
              className="rounded-xl border border-line bg-surface p-7 sm:p-9"
            >
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <div>
                  <label htmlFor="contact-name" className="block text-[13px] font-medium text-ink">
                    Your name <span className="text-cyan-text">*</span>
                  </label>
                  <input
                    id="contact-name"
                    type="text"
                    required
                    maxLength={MAX_NAME_LENGTH}
                    value={name}
                    onChange={(e) => {
                      setName(e.target.value);
                      if (errors.name) setErrors((prev) => ({ ...prev, name: '' }));
                    }}
                    placeholder="Alex Morgan"
                    aria-invalid={Boolean(errors.name)}
                    className={`mt-1.5 w-full rounded-md border bg-white px-3.5 py-2.5 text-[14px] text-ink placeholder:text-ink-subtle/75 transition-colors focus:outline-none ${
                      errors.name ? 'border-red-600' : 'border-line-strong focus:border-cyan-accent'
                    }`}
                  />
                  {errors.name && (
                    <p className="mt-1.5 text-[12px] text-red-700" role="alert">
                      {errors.name}
                    </p>
                  )}
                </div>

                <div>
                  <label htmlFor="contact-email" className="block text-[13px] font-medium text-ink">
                    Your email <span className="text-cyan-text">*</span>
                  </label>
                  <input
                    id="contact-email"
                    type="email"
                    required
                    maxLength={MAX_EMAIL_LENGTH}
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (errors.email) setErrors((prev) => ({ ...prev, email: '' }));
                    }}
                    placeholder="alex@company.com"
                    aria-invalid={Boolean(errors.email)}
                    className={`mt-1.5 w-full rounded-md border bg-white px-3.5 py-2.5 text-[14px] text-ink placeholder:text-ink-subtle/75 transition-colors focus:outline-none ${
                      errors.email ? 'border-red-600' : 'border-line-strong focus:border-cyan-accent'
                    }`}
                  />
                  {errors.email && (
                    <p className="mt-1.5 text-[12px] text-red-700" role="alert">
                      {errors.email}
                    </p>
                  )}
                </div>
              </div>

              <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2">
                <div>
                  <label htmlFor="contact-business" className="block text-[13px] font-medium text-ink">
                    Business name
                  </label>
                  <input
                    id="contact-business"
                    type="text"
                    maxLength={MAX_BUSINESS_LENGTH}
                    value={business}
                    onChange={(e) => {
                      setBusiness(e.target.value);
                      if (errors.business) setErrors((prev) => ({ ...prev, business: '' }));
                    }}
                    placeholder="Optional"
                    className="mt-1.5 w-full rounded-md border border-line-strong bg-white px-3.5 py-2.5 text-[14px] text-ink placeholder:text-ink-subtle/75 transition-colors focus:border-cyan-accent focus:outline-none"
                  />
                  {errors.business && (
                    <p className="mt-1.5 text-[12px] text-red-700" role="alert">
                      {errors.business}
                    </p>
                  )}
                </div>

                <div>
                  <label htmlFor="contact-package" className="block text-[13px] font-medium text-ink">
                    Engagement focus
                  </label>
                  <select
                    id="contact-package"
                    value={packageType}
                    onChange={(e) => setPackageType(e.target.value)}
                    className="mt-1.5 w-full rounded-md border border-line-strong bg-white px-3.5 py-2.5 text-[14px] text-ink transition-colors focus:border-cyan-accent focus:outline-none"
                  >
                    {PACKAGE_OPTIONS.map((option) => (
                      <option key={option} value={option} className="bg-white text-ink">
                        {option}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="mt-5">
                <label htmlFor="contact-message" className="block text-[13px] font-medium text-ink">
                  Tell me about your project <span className="text-cyan-text">*</span>
                </label>
                <textarea
                  id="contact-message"
                  required
                  rows={5}
                  maxLength={MAX_MESSAGE_LENGTH}
                  value={message}
                  onChange={(e) => {
                    setMessage(e.target.value);
                    if (errors.message) setErrors((prev) => ({ ...prev, message: '' }));
                  }}
                  placeholder="Share your goals, the type of website or AI solution you are considering, and your target timeline."
                  aria-invalid={Boolean(errors.message)}
                  className={`mt-1.5 w-full resize-y rounded-md border bg-white px-3.5 py-2.5 text-[14px] leading-[1.6] text-ink placeholder:text-ink-subtle/75 transition-colors focus:outline-none ${
                    errors.message ? 'border-red-600' : 'border-line-strong focus:border-cyan-accent'
                  }`}
                />
                {errors.message && (
                  <p className="mt-1.5 text-[12px] text-red-700" role="alert">
                    {errors.message}
                  </p>
                )}
              </div>

              {/* Hidden honeypot field to catch automated form fillers */}
              <div className="sr-only" aria-hidden="true">
                <label htmlFor="contact-website">Leave this field empty</label>
                <input
                  id="contact-website"
                  name="website"
                  type="text"
                  tabIndex={-1}
                  autoComplete="off"
                  value={website}
                  onChange={(e) => setWebsite(e.target.value)}
                />
              </div>

              <div className="mt-5 rounded-lg border border-line bg-band p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-[13px] font-medium text-ink">
                    <ShieldCheck className="h-4 w-4 text-cyan-text" aria-hidden="true" />
                    <label htmlFor="contact-verification">
                      Quick verification
                      {challenge ? (
                        <span className="ml-1.5 font-mono text-[13px] font-semibold text-cyan-text">
                          {challenge.prompt}
                        </span>
                      ) : (
                        <span className="ml-1.5 font-normal text-ink-subtle">Loading...</span>
                      )}
                    </label>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setSubmitError('');
                      setErrors((prev) => ({ ...prev, challenge: '' }));
                      void loadChallenge();
                    }}
                    disabled={challengeLoading}
                    className="inline-flex items-center gap-1.5 text-[12px] font-medium text-ink-muted transition-colors hover:text-cyan-text disabled:opacity-50 cursor-pointer"
                  >
                    <RefreshCw
                      className={`h-3.5 w-3.5 ${challengeLoading ? 'animate-spin' : ''}`}
                      aria-hidden="true"
                    />
                    <span>New question</span>
                  </button>
                </div>

                <input
                  id="contact-verification"
                  type="text"
                  inputMode="numeric"
                  autoComplete="off"
                  required
                  maxLength={3}
                  value={challengeAnswer}
                  onChange={(e) => {
                    const digitsOnly = e.target.value.replace(/\D/g, '').slice(0, 3);
                    setChallengeAnswer(digitsOnly);
                    if (errors.challenge) setErrors((prev) => ({ ...prev, challenge: '' }));
                  }}
                  placeholder="Enter the answer"
                  aria-invalid={Boolean(errors.challenge)}
                  className={`mt-2.5 w-full max-w-[180px] rounded-md border bg-white px-3.5 py-2 text-[14px] text-ink placeholder:text-ink-subtle/75 transition-colors focus:outline-none ${
                    errors.challenge ? 'border-red-600' : 'border-line-strong focus:border-cyan-accent'
                  }`}
                />
                {errors.challenge && (
                  <p className="mt-1.5 text-[12px] text-red-700" role="alert">
                    {errors.challenge}
                  </p>
                )}
              </div>

              {submitError && (
                <p
                  className="mt-4 rounded-md border border-red-200 bg-red-50 px-3.5 py-2.5 text-[13px] text-red-800"
                  role="alert"
                >
                  {submitError}
                </p>
              )}

              <div className="mt-6 flex flex-col gap-3">
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="submit"
                    disabled={submitting || challengeLoading || !challenge}
                    className="inline-flex items-center gap-2 rounded-md bg-crimson px-6 py-3 text-[14px] font-medium text-white whitespace-nowrap shrink-0 transition-colors duration-150 hover:bg-crimson-hover disabled:opacity-60 cursor-pointer"
                  >
                    <span>
                      {submittingChannel === 'email' ? 'Verifying & Sending...' : 'Send Inquiry'}
                    </span>
                    {submittingChannel !== 'email' && <ArrowUpRight className="h-4 w-4" aria-hidden="true" />}
                  </button>
                  <button
                    type="button"
                    disabled={submitting || challengeLoading || !challenge}
                    onClick={() => void submitInquiry('whatsapp')}
                    className="inline-flex items-center gap-2 rounded-md border border-emerald-600/40 bg-emerald-50 px-5 py-3 text-[14px] font-medium text-emerald-800 whitespace-nowrap shrink-0 transition-colors duration-150 hover:border-emerald-600 hover:bg-emerald-100 disabled:opacity-60 cursor-pointer"
                  >
                    <MessageCircle className="h-4 w-4" aria-hidden="true" />
                    <span>
                      {submittingChannel === 'whatsapp' ? 'Verifying...' : 'Send via WhatsApp'}
                    </span>
                  </button>
                </div>
                <p className="text-[12px] text-ink-subtle">
                  Both email and WhatsApp inquiries are protected with verification &amp; rate limiting.
                </p>
              </div>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
