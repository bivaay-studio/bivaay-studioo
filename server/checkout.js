import crypto from 'node:crypto';
import { CATALOG, MAX_QTY, giftPriceOf, shippingPriceOf, totalsFor } from '../shared/catalog.js';
import { canonState } from '../shared/india.js';
import { fetchProducts, variantsOf } from '../shared/products.js';
import { isEmail, isPincode, normalizeEmail, normalizePhone } from '../shared/validate.js';
import { sendMail } from './mail.js';
import { sendOrderMails } from './orderMail.js';

const clip = (v, n) => String(v ?? '').trim().slice(0, n);
const reply = (status, json) => ({ status, json });
const fail = (error, status = 400) => reply(status, { ok: false, error });
const hmac = (secret, data) => crypto.createHmac('sha256', secret).update(data).digest('hex');
const matches = (a, b) => {
  const x = Buffer.from(String(a));
  const y = Buffer.from(String(b));
  return x.length === y.length && crypto.timingSafeEqual(x, y);
};
const paymentsEnabled = (env) => Boolean(env.RAZORPAY_KEY_ID && env.RAZORPAY_KEY_SECRET);

const MAX_LINES = 15;

function buildOrder(body, catalog) {
  const c = body?.customer ?? {};
  const customer = {
    name: clip(c.name, 100),
    phone: normalizePhone(c.phone),
    email: normalizeEmail(clip(c.email, 120)),
    address: clip(c.address, 300),
    area: clip(c.area, 80),
    city: clip(c.city, 80),
    state: canonState(c.state),
    pincode: clip(c.pincode, 6),
  };
  if (customer.name.length < 2) return { error: 'Apna poora naam daalo.' };
  if (!customer.phone) return { error: '10 digit ka sahi mobile number daalo.' };
  if (!isEmail(customer.email)) return { error: 'Sahi email address daalo.' };
  if (customer.address.length < 5) return { error: 'Poora delivery address daalo (ghar / street / landmark).' };
  if (!isPincode(customer.pincode)) return { error: '6 digit ka sahi PIN code daalo.' };
  if (!customer.city) return { error: 'City ya town daalo.' };
  if (!customer.state) return { error: 'State chuno.' };

  const items = [];
  for (const i of Array.isArray(body.items) ? body.items.slice(0, MAX_LINES + 1) : []) {
    const product = Object.hasOwn(catalog, i?.productId) ? catalog[i.productId] : undefined;
    const price = product && Object.hasOwn(product.variants, i.variant) ? product.variants[i.variant] : undefined;
    const qty = Number(i?.qty);
    if (!price || !Number.isInteger(qty) || qty < 1 || qty > MAX_QTY) {
      return { error: 'Cart mein kuch badal gaya hai. Page refresh karke dobara try karo.' };
    }
    const { productId, variant } = i;
    items.push({
      productId,
      name: product.name,
      variant,
      qty,
      price,
      giftPrice: giftPriceOf(product),
      shippingPrice: shippingPriceOf(product),
      personalisationNote: clip(i.personalisationNote, 200),
    });
  }
  if (!items.length) return { error: 'Cart khaali hai.' };
  if (items.length > MAX_LINES) return { error: `Ek order mein ${MAX_LINES} se zyada alag items nahi ho sakte. Do orders mein baant do.` };

  const giftWrap = Boolean(body.giftWrap);
  return {
    order: {
      orderId: `BIV-${Date.now().toString(36)}-${crypto.randomBytes(2).toString('hex')}`.toUpperCase(),
      customerName: customer.name,
      phone: customer.phone,
      email: customer.email,
      address: customer.address,
      area: customer.area,
      city: customer.city,
      state: customer.state,
      pincode: customer.pincode,
      giftWrap,
      giftMessage: giftWrap ? clip(body.giftMessage, 200) : '',
      items,
      ...totalsFor(items, giftWrap),
      createdAt: new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' }),
    },
  };
}

/* ---------- Razorpay is the order book ----------
 * The whole order is stored inside the Razorpay order's `notes` (max 15 notes of 256 characters), so any later
 * step (payment check, webhook) can rebuild it from Razorpay alone. No database is needed. */

const CHUNK = 240;
const CHUNKS = 11;
const RELEASED = 'released';

function packOrder(o) {
  const json = JSON.stringify({
    id: o.orderId, n: o.customerName, p: o.phone, e: o.email, a: o.address, t: o.area, c: o.city, s: o.state, z: o.pincode,
    g: o.giftWrap ? 1 : 0, m: o.giftMessage, d: o.createdAt,
    i: o.items.map((i) => [i.productId, i.name, i.variant, i.qty, i.price, i.giftPrice, i.shippingPrice, i.personalisationNote]),
  });
  const parts = json.match(new RegExp(`[\\s\\S]{1,${CHUNK}}`, 'g'));
  if (parts.length > CHUNKS) return null;
  return {
    orderId: o.orderId,
    customer: `${o.customerName} | ${o.phone} | ${o.email}`.slice(0, 250),
    ...Object.fromEntries(parts.map((p, n) => [`o${n + 1}`, p])),
  };
}

function unpackOrder(notes) {
  try {
    let json = '';
    for (let n = 1; notes?.[`o${n}`]; n++) json += notes[`o${n}`];
    const d = JSON.parse(json);
    const items = d.i.map(([productId, name, variant, qty, price, giftPrice, shippingPrice, personalisationNote]) => ({
      productId, name, variant, qty, price, giftPrice, shippingPrice, personalisationNote,
    }));
    const giftWrap = d.g === 1;
    return {
      orderId: d.id, customerName: d.n, phone: d.p, email: d.e, address: d.a, area: d.t, city: d.c, state: d.s, pincode: d.z,
      giftWrap, giftMessage: d.m, items, ...totalsFor(items, giftWrap), createdAt: d.d,
    };
  } catch {
    return null;
  }
}

async function razorpay(env, path, init = {}) {
  const res = await fetch(`https://api.razorpay.com/v1${path}`, {
    ...init,
    headers: {
      Authorization: `Basic ${Buffer.from(`${env.RAZORPAY_KEY_ID}:${env.RAZORPAY_KEY_SECRET}`).toString('base64')}`,
      'Content-Type': 'application/json',
    },
    signal: AbortSignal.timeout(8000),
  }).catch(() => null);
  return { ok: Boolean(res?.ok), status: res?.status ?? 0, json: res ? await res.json().catch(() => null) : null };
}

const fetchRzpOrder = async (env, id) => {
  const r = await razorpay(env, `/orders/${encodeURIComponent(id)}`);
  return r.ok && r.json?.id ? r.json : null;
};

const markerSet = (notes, key) => Boolean(notes?.[key]) && notes[key] !== RELEASED;

async function setMarker(env, rzOrder, key, value) {
  const notes = { ...rzOrder.notes, [key]: value };
  const r = await razorpay(env, `/orders/${rzOrder.id}`, { method: 'PATCH', body: JSON.stringify({ notes }) });
  if (!r.ok) console.error(`Could not update notes on ${rzOrder.id}`);
  rzOrder.notes = notes;
  return r.ok;
}

/**
 * "Send this email only once per order." The marker is written to the Razorpay order BEFORE sending, so the
 * payment check and the webhook (which usually arrive within a second of each other) do not both send it.
 * If sending fails the marker is released so the next attempt (a webhook retry) can try again.
 */
async function sendOnce(env, rzOrder, marker, markerValue, order, status, meta) {
  if (markerSet(rzOrder.notes, marker)) return 'already';
  await setMarker(env, rzOrder, marker, markerValue);
  const sent = await sendOrderMails(env, order, status, { ...meta, razorpayOrderId: rzOrder.id });
  if (!sent) {
    await setMarker(env, rzOrder, marker, RELEASED);
    return 'failed';
  }
  return 'sent';
}

export const checkoutConfig = (env) => reply(200, { ok: true, paymentsEnabled: paymentsEnabled(env) });

export async function createOrder(body, env) {
  if (!body || body.website) return fail('Bad request');
  let saved;
  try {
    saved = await fetchProducts(env, ['name', 'price', 'options', 'available', 'giftPrice', 'shippingPrice']);
  } catch (e) {
    console.error(e);
    return fail('Order abhi place nahi ho paaya. Thodi der mein try karo.', 502);
  }
  const catalog = saved ? Object.fromEntries(saved.filter((p) => p.available).map((p) => [p.id, { name: p.name, variants: variantsOf(p), giftPrice: p.giftPrice, shippingPrice: p.shippingPrice }])) : CATALOG;
  const { order, error } = buildOrder(body, catalog);
  if (error) return fail(error);

  // No online payments set up: the order is "placed" once the shop owner has been emailed.
  if (!paymentsEnabled(env)) {
    if (!(await sendOrderMails(env, order, 'pending'))) return fail('Order abhi place nahi ho paaya. Thodi der mein try karo.', 502);
    return reply(200, { ok: true, order: { ...order, paymentStatus: 'pending' } });
  }

  // Online payments: nothing is emailed yet. The order only counts once the payment succeeds.
  const notes = packOrder(order);
  if (!notes) return fail('Cart bahut bada hai. Do alag orders mein baant do.');
  const created = await razorpay(env, '/orders', {
    method: 'POST',
    body: JSON.stringify({ amount: order.total * 100, currency: 'INR', receipt: order.orderId, notes }),
  });
  if (!created.ok || !created.json?.id) {
    console.error('Razorpay order creation failed:', created.status, created.json?.error?.description ?? '');
    if (created.status === 401) return fail('Payment setup mein problem hai (Razorpay keys galat hain). Shop owner ko batao.', 401);
    return fail('Payment shuru nahi ho paaya. Dobara try karo.', created.status ? 500 : 502);
  }
  const { id, amount, currency } = created.json;
  return reply(200, { ok: true, order, payment: { keyId: env.RAZORPAY_KEY_ID, razorpayOrderId: id, amount, currency } });
}

/** Called by the browser right after Razorpay Checkout reports success. */
export async function verifyPayment(body, env) {
  if (!paymentsEnabled(env)) return fail('Payments are not enabled', 503);
  const { razorpay_order_id: orderId, razorpay_payment_id: paymentId, razorpay_signature: signature } = body ?? {};
  if (!/^order_\w+$/.test(orderId ?? '') || !/^pay_\w+$/.test(paymentId ?? '')) return fail('Payment verify nahi hua.');
  if (!matches(signature, hmac(env.RAZORPAY_KEY_SECRET, `${orderId}|${paymentId}`))) return fail('Payment verify nahi hua.');

  const rzOrder = await fetchRzpOrder(env, orderId);
  if (!rzOrder) return fail('Payment check nahi ho paaya. Dobara try karo.', 502);
  const order = unpackOrder(rzOrder.notes);
  if (!order) return fail('Order nahi mila.', 404);

  // Signature is genuine but Razorpay has not marked the order paid yet: the webhook will finish the job.
  if (rzOrder.status !== 'paid') return reply(200, { ok: true, order: { ...order, paymentStatus: 'verifying', paymentId } });

  await sendOnce(env, rzOrder, 'mailPaid', paymentId, order, 'paid', { paymentId });
  return reply(200, { ok: true, order: { ...order, paymentStatus: 'paid', paymentId } });
}

/** Razorpay calls this by itself (set it up in the Dashboard). It is the safety net when the browser never reports back. */
export async function razorpayWebhook(raw, signature, env) {
  const secret = env.RAZORPAY_WEBHOOK_SECRET;
  if (!secret || !matches(signature, hmac(secret, raw))) return fail('Invalid signature');
  let event;
  try {
    event = JSON.parse(raw);
  } catch {
    return fail('Bad request');
  }
  const { event: name, payload } = event;
  const payment = payload?.payment?.entity;
  const orderId = payload?.order?.entity?.id ?? payment?.order_id;
  if ((name !== 'order.paid' && name !== 'payment.failed') || !orderId) return reply(200, { ok: true });

  const rzOrder = await fetchRzpOrder(env, orderId);
  if (!rzOrder) return fail('Order lookup failed', 500);
  const order = unpackOrder(rzOrder.notes);
  if (!order) return reply(200, { ok: true }); // Not an order made by this shop (for example a Dashboard payment link).

  let result;
  if (name === 'order.paid') {
    result = await sendOnce(env, rzOrder, 'mailPaid', payment?.id ?? 'paid', order, 'paid', { paymentId: payment?.id });
  } else if (rzOrder.status === 'paid') {
    result = 'already'; // An earlier attempt failed but a later one went through: nothing to report.
  } else {
    const reason = clip(payment?.error_description, 150);
    result = await sendOnce(env, rzOrder, 'mailFail', payment?.id ?? 'failed', order, 'failed', { paymentId: payment?.id, reason });
  }
  return result === 'failed' ? fail('Mail failed', 500) : reply(200, { ok: true });
}

export async function contact(body, env) {
  if (!body || body.website) return fail('Bad request');
  const [name, reach, topic, message] = [clip(body.name, 100), clip(body.reach, 120), clip(body.topic, 80), clip(body.message, 1500)];
  if (!name || !reach || !message) return fail('Naam, contact aur message teeno bharo.');
  const sent = await sendMail(env, {
    subject: `Enquiry: ${topic} - ${name}`,
    replyTo: reach.includes('@') ? reach : '',
    text: `${name} | ${reach}\nTopic: ${topic}\n\n${message}`,
  });
  return sent ? reply(200, { ok: true }) : fail('Message nahi gaya. WhatsApp pe try karo.', 502);
}
