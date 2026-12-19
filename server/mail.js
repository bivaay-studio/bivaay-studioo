import nodemailer from 'nodemailer';

const esc = (v) =>
  String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

/** Tests put a fake transport here. In production it stays empty and Gmail is used. */
export const mailer = { transporter: null };

export const adminAddress = (env) => env.ORDER_TO_EMAIL || env.GMAIL_USER;

/** Sends one email. `to` defaults to the shop owner. Returns true only if the mail was handed to the mail server. */
export async function sendMail(env, { to, subject, text, html, replyTo }) {
  if (!mailer.transporter) {
    if (!env.GMAIL_USER || !env.GMAIL_APP_PASSWORD) return false;
    mailer.transporter = nodemailer.createTransport({ service: 'gmail', auth: { user: env.GMAIL_USER, pass: env.GMAIL_APP_PASSWORD } });
  }
  try {
    await mailer.transporter.sendMail({
      from: `"Bivaay Studio" <${env.GMAIL_USER}>`,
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
