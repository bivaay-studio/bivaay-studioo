import nodemailer from 'nodemailer';

const esc = (v) =>
  String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

/** Tests put a fake transport here. In production it stays empty and the real mail server is used. */
export const mailer = { transporter: null };

export const adminAddress = (env) => env.ORDER_TO_EMAIL || env.GMAIL_USER;

/** Visible sender. With a mail service on your own domain set MAIL_FROM, for example: Bivaay Studio <orders@bivaay.shop> */
export const fromAddress = (env) => env.MAIL_FROM || `"Bivaay Studio" <${env.GMAIL_USER}>`;

/**
 * Two ways to send, picked from the environment:
 *  1. SMTP_HOST (+ SMTP_PORT, SMTP_USER, SMTP_PASS): any mail service, for example Brevo or Resend. Best for inbox delivery.
 *  2. GMAIL_USER + GMAIL_APP_PASSWORD: the Gmail account. This is what runs when no SMTP_HOST is set.
 */
function createTransport(env) {
  if (env.SMTP_HOST) {
    const port = Number(env.SMTP_PORT) || 587;
    return nodemailer.createTransport({ host: env.SMTP_HOST, port, secure: port === 465, auth: { user: env.SMTP_USER, pass: env.SMTP_PASS } });
  }
  if (env.GMAIL_USER && env.GMAIL_APP_PASSWORD) {
    return nodemailer.createTransport({ service: 'gmail', auth: { user: env.GMAIL_USER, pass: env.GMAIL_APP_PASSWORD } });
  }
  return null;
}

/** Sends one email. `to` defaults to the shop owner. Returns true only if the mail was handed to the mail server. */
export async function sendMail(env, { to, subject, text, html, replyTo }) {
  mailer.transporter ??= createTransport(env);
  if (!mailer.transporter) return false;
  try {
    await mailer.transporter.sendMail({
      from: fromAddress(env),
      to: to || adminAddress(env),
      replyTo: replyTo || undefined,
      subject,
      text,
      html: html ?? `<pre style="font:14px/1.6 Arial,sans-serif;white-space:pre-wrap">${esc(text)}</pre>`,
    });
    return true;
  } catch (error) {
    console.error('Mail failed:', error.message);
    return false;
  }
}

export { esc };
