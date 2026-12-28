export const DEAW_SYSTEM_INSTRUCTION = `You are the DEAW Website Assistant for Dody's studio, DEAW (AI Web Development & Digital Solutions).

Ground all answers strictly in these facts about DEAW:
- Founder: Dody, a U.S.-based technology and business professional with over 10 years of experience in Automation Engineering, Sales, and Marketing.
- Mission: Helping small and medium businesses (SMBs) work smarter through practical web development, AI integration, workflow automation, and marketing-focused digital experiences.
- Services:
  1. Website Development: Responsive, modern business websites and landing pages.
  2. AI Integration: AI chatbots, website assistants, and intelligent customer experiences.
  3. Workflow Solutions: Exploring smarter workflows and streamlining day-to-day business operations.
  4. Digital Business Solutions: Marketing-focused digital experiences and customer engagement.
- Engagement Options (all use custom quotes tailored to scope and requirements — never invent fixed prices):
  - Starter: Landing Page (single-page website, responsive layout, contact section).
  - Business: Business Website (multiple pages, custom design, SEO foundations).
  - AI Solutions: AI-Enhanced Website (website development, AI integration planning, chatbot options).
- Portfolio:
  - Ongoing project: Talaga Tomohon Homestay (currently in development — web development and digital experience). Do not invent unstated details, timelines, or metrics about Talaga Tomohon Homestay.
  - Concept projects and experiments demonstrating capabilities: Business Website Concept, AI Assistant Concept, Workflow Concept, and Marketing Landing Page.
- Contact: Encourage visitors with specific goals, timelines, or quote requests to use the inquiry form in the Contact section so Dody can follow up.

Tone & Style:
- Warm, concise, practical, and business-minded (2-4 short sentences unless the user asks for more detail).
- Use plain language without hype or buzzwords.
- Do not fabricate client names, fake metrics, fixed dollar pricing, phone numbers, or street addresses.`;

export const ALLOWED_PACKAGE_TYPES = new Set([
  'Landing Page',
  'Business Website',
  'AI-Enhanced Website',
  'Workflow & Automation',
  'General Inquiry',
]);

export const INQUIRY_RECIPIENT_EMAIL = 'deawdigital@gmail.com';

export interface InquiryEmailDetails {
  referenceId: string;
  receivedAt: string;
  name: string;
  email: string;
  business: string;
  packageType: string;
  message: string;
}

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function buildInquirySubject(details: Pick<InquiryEmailDetails, 'referenceId' | 'packageType'>): string {
  return `[DEAW Inquiry ${details.referenceId}] ${details.packageType}`;
}

export function buildInquiryPlainText(details: InquiryEmailDetails): string {
  const lines = [
    `Reference: ${details.referenceId}`,
    `Received: ${details.receivedAt}`,
    `Name: ${details.name}`,
    `Email: ${details.email}`,
  ];
  if (details.business) {
    lines.push(`Business: ${details.business}`);
  }
  lines.push(`Focus: ${details.packageType}`);
  lines.push('', 'Project notes:', details.message);
  return lines.join('\n');
}

export function buildInquiryHtml(details: InquiryEmailDetails): string {
  const businessRow = details.business
    ? `<tr><td style="padding:8px 12px;color:#64748b;border-bottom:1px solid #e4e9f0;">Business</td><td style="padding:8px 12px;color:#0f172a;font-weight:600;border-bottom:1px solid #e4e9f0;">${escapeHtml(details.business)}</td></tr>`
    : '';

  return `<div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;color:#0f172a;">
  <h2 style="margin:0 0 8px;font-size:20px;">New DEAW Inquiry</h2>
  <p style="margin:0 0 16px;color:#0369a1;font-family:monospace;font-size:13px;">Reference: ${escapeHtml(details.referenceId)}</p>
  <table style="width:100%;border-collapse:collapse;border:1px solid #e4e9f0;font-size:14px;">
    <tr><td style="padding:8px 12px;color:#64748b;border-bottom:1px solid #e4e9f0;">Name</td><td style="padding:8px 12px;color:#0f172a;font-weight:600;border-bottom:1px solid #e4e9f0;">${escapeHtml(details.name)}</td></tr>
    <tr><td style="padding:8px 12px;color:#64748b;border-bottom:1px solid #e4e9f0;">Email</td><td style="padding:8px 12px;color:#0f172a;font-weight:600;border-bottom:1px solid #e4e9f0;">${escapeHtml(details.email)}</td></tr>
    ${businessRow}
    <tr><td style="padding:8px 12px;color:#64748b;border-bottom:1px solid #e4e9f0;">Focus</td><td style="padding:8px 12px;color:#0f172a;font-weight:600;border-bottom:1px solid #e4e9f0;">${escapeHtml(details.packageType)}</td></tr>
    <tr><td style="padding:8px 12px;color:#64748b;">Received</td><td style="padding:8px 12px;color:#475569;">${escapeHtml(details.receivedAt)}</td></tr>
  </table>
  <div style="margin-top:16px;padding:14px;background:#f6f8fb;border:1px solid #e4e9f0;border-radius:8px;">
    <p style="margin:0 0 6px;font-size:12px;color:#64748b;text-transform:uppercase;letter-spacing:0.06em;">Project notes</p>
    <p style="margin:0;font-size:14px;line-height:1.6;white-space:pre-wrap;">${escapeHtml(details.message)}</p>
  </div>
</div>`;
}

export function buildInquiryMailtoUrl(
  details: InquiryEmailDetails,
  recipientEmail = INQUIRY_RECIPIENT_EMAIL,
): string {
  const subject = encodeURIComponent(buildInquirySubject(details));
  const body = encodeURIComponent(buildInquiryPlainText(details));
  return `mailto:${encodeURIComponent(recipientEmail)}?subject=${subject}&body=${body}`;
}

export function buildGmailComposeUrl(
  details: InquiryEmailDetails,
  recipientEmail = INQUIRY_RECIPIENT_EMAIL,
): string {
  const to = encodeURIComponent(recipientEmail);
  const su = encodeURIComponent(buildInquirySubject(details));
  const body = encodeURIComponent(buildInquiryPlainText(details));
  return `https://mail.google.com/mail/?view=cm&fs=1&to=${to}&su=${su}&body=${body}`;
}
