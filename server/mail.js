import nodemailer from 'nodemailer';

const esc = (v) =>
  String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

let transporter;

export async function sendMail(env, { subject, text, replyTo }) {
  if (!env.GMAIL_USER || !env.GMAIL_APP_PASSWORD) return false;
  transporter ??= nodemailer.createTransport({
    service: 'gmail',
    auth: { user: env.GMAIL_USER, pass: env.GMAIL_APP_PASSWORD },
  });
  try {
    await transporter.sendMail({
      from: `"Bivaay Studio" <${env.GMAIL_USER}>`,
      to: env.ORDER_TO_EMAIL || env.GMAIL_USER,
      replyTo: replyTo || undefined,
      subject,
      text,
      html: `<pre style="font:14px/1.6 Arial,sans-serif;white-space:pre-wrap">${esc(text)}</pre>`,
    });
    return true;
  } catch (error) {
    console.error('Mail failed:', error.message);
    return false;
  }
}
