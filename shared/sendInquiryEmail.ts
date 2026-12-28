import {
  INQUIRY_RECIPIENT_EMAIL,
  buildInquiryHtml,
  buildInquiryPlainText,
  buildInquirySubject,
  type InquiryEmailDetails,
} from './deawConfig.ts';

export interface EmailEnvConfig {
  resendApiKey?: string;
  toEmail?: string;
  fromEmail?: string;
}

export interface EmailDeliveryResult {
  sent: boolean;
  recipientEmail: string;
  error?: string;
}

function isSimpleValidEmail(value: string): boolean {
  return value.length >= 5 && value.length <= 160 && !/[\s\r\n]/.test(value) && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value);
}

export async function sendInquiryEmail(
  details: InquiryEmailDetails,
  config: EmailEnvConfig,
): Promise<EmailDeliveryResult> {
  const candidateTo = config.toEmail?.trim();
  const recipientEmail = candidateTo && isSimpleValidEmail(candidateTo)
    ? candidateTo
    : INQUIRY_RECIPIENT_EMAIL;

  const apiKey = config.resendApiKey?.trim();
  if (!apiKey) {
    return { sent: false, recipientEmail };
  }

  const fromEmail = config.fromEmail?.trim() || 'DEAW Website <onboarding@resend.dev>';

  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: fromEmail,
        to: [recipientEmail],
        reply_to: details.email,
        subject: buildInquirySubject(details),
        text: buildInquiryPlainText(details),
        html: buildInquiryHtml(details),
      }),
    });

    if (!response.ok) {
      const errorText = await response.text().catch(() => '');
      console.error('Resend API rejected inquiry email:', response.status, errorText.slice(0, 240));
      return {
        sent: false,
        recipientEmail,
        error: 'Your inquiry passed verification, but automatic email delivery failed. Please use the Gmail button below or try again later.',
      };
    }

    return { sent: true, recipientEmail };
  } catch (err) {
    console.error('Failed to reach email service:', err instanceof Error ? err.message : 'unknown');
    return {
      sent: false,
      recipientEmail,
      error: 'Could not reach the email delivery service. Please use the Gmail button below or try again later.',
    };
  }
}
