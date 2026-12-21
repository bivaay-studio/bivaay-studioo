import { sendMail } from './mail.js';

const clip = (v, n) => String(v ?? '').trim().slice(0, n);
const reply = (status, json) => ({ status, json });

/**
 * WhatsApp alert through CallMeBot (free, works with your own number).
 * One-time setup: send "I allow callmebot to send me messages" to +34 644 51 95 23 on WhatsApp,
 * you get an API key back. Put the number and key in CALLMEBOT_PHONE and CALLMEBOT_APIKEY.
 */
async function whatsAppAlert(env, message) {
  if (!env.CALLMEBOT_PHONE || !env.CALLMEBOT_APIKEY) return false;
  try {
    const url = `https://api.callmebot.com/whatsapp.php?phone=${encodeURIComponent(env.CALLMEBOT_PHONE.replace(/\D/g, ''))}&text=${encodeURIComponent(message)}&apikey=${encodeURIComponent(env.CALLMEBOT_APIKEY)}`;
    const res = await fetch(url);
    return res.ok;
  } catch (error) {
    console.error('WhatsApp alert failed:', error.message);
    return false;
  }
}

/**
 * Tells the admin a customer posted a review. The review itself is already saved in Firestore by the
 * shop, so this never fails the customer: a missing mail setup just means no alert is sent.
 */
export async function review(body, env) {
  if (!body || body.website) return reply(400, { ok: false, error: 'Bad request' });
  const name = clip(body.name, 80);
  const email = clip(body.email, 120);
  const text = clip(body.text, 1000);
  const productName = clip(body.productName, 180);
  const rating = Math.round(Number(body.rating));
  if (!name || !text || !productName || !(rating >= 1 && rating <= 5) || !/^\S+@\S+\.\S+$/.test(email)) {
    return reply(400, { ok: false, error: 'Bad request' });
  }

  const stars = `${rating}/5 ${'★'.repeat(rating)}${'☆'.repeat(5 - rating)}`;
  const mailed = await sendMail(env, {
    subject: `New review (${rating}★): ${productName} - ${name}`,
    replyTo: email,
    text: [
      `${name} just reviewed "${productName}".`,
      '',
      `Rating: ${stars}`,
      `Email: ${email}`,
      '',
      text,
      '',
      'It is hidden until you approve it. To show, edit or delete it: Admin > Reviews.',
      `Reply to this email to write back to ${name}.`,
    ].join('\n'),
  });
  const whatsapp = await whatsAppAlert(env, `New ${rating}★ review on ${productName} from ${name} (${email}): ${text.slice(0, 300)}`);

  return reply(200, { ok: true, notified: mailed || whatsapp });
}
