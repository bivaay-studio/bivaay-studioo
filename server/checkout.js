import crypto from 'node:crypto';
import { CATALOG, MAX_QTY, giftPriceOf, shippingPriceOf, totalsFor } from '../shared/catalog.js';
import { fetchProducts, variantsOf } from '../shared/products.js';
import { sendMail } from './mail.js';

const clip = (v, n) => String(v ?? '').trim().slice(0, n);
const inr = (n) => `Rs. ${Number(n).toLocaleString('en-IN')}`;
const reply = (status, json) => ({ status, json });
const fail = (error, status = 400) => reply(status, { ok: false, error });
const hmac = (secret, data) => crypto.createHmac('sha256', secret).update(data).digest('hex');
const matches = (a, b) => {
  const x = Buffer.from(String(a));
  const y = Buffer.from(String(b));
  return x.length === y.length && crypto.timingSafeEqual(x, y);
};
const paymentsEnabled = (env) => Boolean(env.RAZORPAY_KEY_ID && env.RAZORPAY_KEY_SECRET);

function buildOrder(body, catalog) {
  const c = body?.customer ?? {};
  const customer = {
    name: clip(c.name, 100),
    phone: clip(c.phone, 20).replace(/\D/g, '').slice(-10),
    email: clip(c.email, 120),
    address: clip(c.address, 300),
    city: clip(c.city, 80),
    pincode: clip(c.pincode, 6),
  };
  if (!customer.name || !customer.address || !customer.city) return { error: 'Naam aur poora address bharna zaroori hai.' };
  if (!/^[6-9]\d{9}$/.test(customer.phone)) return { error: '10 digit ka sahi mobile number daalo.' };
  if (!/^\S+@\S+\.\S+$/.test(customer.email)) return { error: 'Sahi email address daalo.' };
  if (!/^[1-9]\d{5}$/.test(customer.pincode)) return { error: '6 digit ka sahi PIN code daalo.' };

  const items = [];
  for (const i of Array.isArray(body.items) ? body.items.slice(0, 30) : []) {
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

  const giftWrap = Boolean(body.giftWrap);
  return {
    order: {
      orderId: `BIV-${Date.now().toString(36)}-${crypto.randomBytes(2).toString('hex')}`.toUpperCase(),
      customerName: customer.name,
      phone: customer.phone,
      email: customer.email,
      address: customer.address,
      city: customer.city,
      pincode: customer.pincode,
      giftWrap,
      giftMessage: giftWrap ? clip(body.giftMessage, 200) : '',
      items,
      ...totalsFor(items, giftWrap),
      createdAt: new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' }),
    },
  };
}

const itemLines = (order) =>
  order.items.map(
    (i) => `${i.name} (${i.variant}) x${i.qty} = ${inr(i.price * i.qty)}${i.personalisationNote ? ` [Note: ${i.personalisationNote}]` : ''}`,
  );

const mailOrder = (env, o, payment) =>
  sendMail(env, {
    subject: `${payment.label}: ${o.orderId} - ${o.customerName} - ${inr(o.total)}`,
    replyTo: o.email,
    text: [
      `Order ${o.orderId} (${o.createdAt})`,
      `Payment: ${payment.detail}`,
      '',
      `${o.customerName} | ${o.phone} | ${o.email}`,
      `${o.address}, ${o.city} - ${o.pincode}`,
      '',
      ...itemLines(o),
      '',
      `Subtotal: ${inr(o.subtotal)}`,
      ...(o.wrapFee ? [`Gift wrap (ribbon + handwritten card): ${inr(o.wrapFee)}`] : []),
      ...(o.giftMessage ? [`Card message: ${o.giftMessage}`] : []),
      `Shipping: ${o.shippingFee ? inr(o.shippingFee) : 'FREE'}`,
      `Total: ${inr(o.total)}`,
    ].join('\n'),
  });

function razorpayNotes(o) {
  const items = [...itemLines(o), ...(o.giftMessage ? [`Card: ${o.giftMessage}`] : [])].join('; ');
  const chunks = items.match(/[\s\S]{1,250}/g).slice(0, 8);
  return {
    orderId: o.orderId,
    customer: `${o.customerName} | ${o.phone} | ${o.email}`.slice(0, 250),
    address: `${o.address}, ${o.city} - ${o.pincode}`.slice(0, 250),
    ...Object.fromEntries(chunks.map((chunk, n) => [`items${n + 1}`, chunk])),
  };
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

  if (!paymentsEnabled(env)) {
    const sent = await mailOrder(env, order, { label: 'New order (payment pending)', detail: 'PENDING - collect from customer' });
    if (!sent) return fail('Order abhi place nahi ho paaya. Thodi der mein try karo.', 502);
    return reply(200, { ok: true, order: { ...order, paymentStatus: 'pending' } });
  }

  const res = await fetch('https://api.razorpay.com/v1/orders', {
    method: 'POST',
    headers: {
      Authorization: `Basic ${Buffer.from(`${env.RAZORPAY_KEY_ID}:${env.RAZORPAY_KEY_SECRET}`).toString('base64')}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ amount: order.total * 100, currency: 'INR', receipt: order.orderId, notes: razorpayNotes(order) }),
  }).catch(() => null);
  if (!res?.ok) return fail('Payment shuru nahi ho paaya. Dobara try karo.', 502);
  const { id, amount, currency } = await res.json();
  const token = hmac(env.RAZORPAY_KEY_SECRET, `${id}.${JSON.stringify(order)}`);
  return reply(200, { ok: true, order, payment: { keyId: env.RAZORPAY_KEY_ID, razorpayOrderId: id, amount, currency, token } });
}

export async function verifyPayment(body, env) {
  if (!paymentsEnabled(env)) return fail('Payments are not enabled', 503);
  const { order, token, razorpay_order_id: orderId, razorpay_payment_id: paymentId, razorpay_signature: signature } = body ?? {};
  const secret = env.RAZORPAY_KEY_SECRET;
  if (!matches(signature, hmac(secret, `${orderId}|${paymentId}`)) || !matches(token, hmac(secret, `${orderId}.${JSON.stringify(order)}`))) {
    return fail('Payment verify nahi hua.');
  }
  await mailOrder(env, order, { label: 'PAID order', detail: `PAID - ${paymentId}` });
  return reply(200, { ok: true, order: { ...order, paymentStatus: 'paid', paymentId } });
}

export async function razorpayWebhook(raw, signature, env) {
  const secret = env.RAZORPAY_WEBHOOK_SECRET;
  if (!secret || !matches(signature, hmac(secret, raw))) return fail('Invalid signature');
  const { event, payload } = JSON.parse(raw);
  if (event !== 'order.paid') return reply(200, { ok: true });
  const { notes, amount_paid: paid } = payload.order.entity;
  const sent = await sendMail(env, {
    subject: `Payment captured: ${notes.orderId} - ${inr(paid / 100)}`,
    text: [`Payment ID: ${payload.payment.entity.id}`, ...Object.entries(notes).map(([k, v]) => `${k}: ${v}`)].join('\n'),
  });
  return sent ? reply(200, { ok: true }) : fail('Mail failed', 500);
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
