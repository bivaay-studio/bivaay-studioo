import { adminAddress, esc, sendMail } from './mail.js';

const inr = (n) => `Rs. ${Number(n).toLocaleString('en-IN')}`;

const STATUS = {
  paid: { badge: 'PAID', color: '#1B6B3A', admin: 'PAID order', title: 'Payment received. Your order is confirmed!' },
  pending: { badge: 'PAYMENT PENDING', color: '#9A6700', admin: 'New order (payment pending)', title: 'We have received your order!' },
  failed: { badge: 'PAYMENT FAILED', color: '#B3261E', admin: 'PAYMENT FAILED', title: 'Your payment did not go through' },
};

const placeLine = (o) => [o.address, o.area, o.city, o.state].filter(Boolean).join(', ') + ` - ${o.pincode}`;

const itemLines = (o) =>
  o.items.map((i) => `${i.name} (${i.variant}) x${i.qty} = ${inr(i.price * i.qty)}${i.personalisationNote ? ` [Note: ${i.personalisationNote}]` : ''}`);

const totalLines = (o) => [
  `Subtotal: ${inr(o.subtotal)}`,
  ...(o.wrapFee ? [`Gift wrap (ribbon + handwritten card): ${inr(o.wrapFee)}`] : []),
  ...(o.giftMessage ? [`Card message: ${o.giftMessage}`] : []),
  `Shipping: ${o.shippingFee ? inr(o.shippingFee) : 'FREE'}`,
  `Total: ${inr(o.total)}`,
];

function paymentLine(status, { paymentId, reason }) {
  if (status === 'paid') return `PAID${paymentId ? ` (Payment ID: ${paymentId})` : ''}`;
  if (status === 'failed') return `FAILED${reason ? `: ${reason}` : ''}`;
  return 'PENDING (payment not collected yet)';
}

function customerIntro(status, o, { reason }) {
  if (status === 'paid') return ['We have received your payment and started on your order. We will message you when it ships.'];
  if (status === 'failed') {
    return [
      `The payment for order ${o.orderId} failed${reason ? ` (${reason})` : ''}, so the order was not placed.`,
      'If any amount was debited, your bank usually returns it within 5 to 7 working days.',
      'Your cart is still saved on our website. You can open it and try the payment again whenever you like.',
    ];
  }
  return ['Your payment is still pending. We will contact you on your phone number or this email to complete it.'];
}

function html(heading, color, badge, lines, o, extra) {
  const row = (a, b, bold) => `<tr><td style="padding:4px 0">${a}</td><td style="padding:4px 0;text-align:right;white-space:nowrap${bold ? ';font-weight:bold' : ''}">${b}</td></tr>`;
  const items = o.items.map((i) => row(`${esc(i.name)} (${esc(i.variant)}) &times; ${i.qty}${i.personalisationNote ? `<br><small>Note: ${esc(i.personalisationNote)}</small>` : ''}`, esc(inr(i.price * i.qty))));
  const totals = [
    row('Subtotal', esc(inr(o.subtotal))),
    ...(o.wrapFee ? [row('Gift wrap', esc(inr(o.wrapFee)))] : []),
    row('Shipping', o.shippingFee ? esc(inr(o.shippingFee)) : 'FREE'),
    row('Total', esc(inr(o.total)), true),
  ];
  return `<div style="font:14px/1.6 Arial,sans-serif;color:#292B2A;max-width:560px;margin:0 auto;padding:16px">
<h2 style="color:#17464A;margin:0 0 8px">${esc(heading)}</h2>
<p style="margin:0 0 12px"><span style="background:${color};color:#fff;padding:3px 10px;border-radius:12px;font-size:12px;font-weight:bold">${esc(badge)}</span></p>
${lines.map((l) => `<p style="margin:0 0 8px">${esc(l)}</p>`).join('')}
<p style="margin:12px 0 4px"><b>Order ${esc(o.orderId)}</b> &middot; ${esc(o.createdAt)}</p>
<table style="width:100%;border-collapse:collapse;border-top:1px solid #ddd;border-bottom:1px solid #ddd;margin:8px 0">${items.join('')}</table>
<table style="width:100%;border-collapse:collapse">${totals.join('')}</table>
${o.giftMessage ? `<p style="margin:8px 0">Card message: ${esc(o.giftMessage)}</p>` : ''}
<p style="margin:12px 0 4px"><b>Delivery to</b><br>${esc(o.customerName)}<br>${esc(placeLine(o))}<br>${esc(o.phone)} &middot; ${esc(o.email)}</p>
${extra ? `<p style="margin:12px 0 0;color:#666">${esc(extra)}</p>` : ''}
<p style="margin:16px 0 0;color:#666">Bivaay Studio</p></div>`;
}

/** The two emails (shop owner, customer) for one order status. `meta`: { paymentId, reason, razorpayOrderId }. */
export function buildMails(env, o, status, meta = {}) {
  const s = STATUS[status];
  const pay = paymentLine(status, meta);
  const adminText = [
    `Order ${o.orderId} (${o.createdAt})`,
    `Payment: ${pay}`,
    ...(meta.razorpayOrderId ? [`Razorpay order: ${meta.razorpayOrderId}`] : []),
    '',
    `${o.customerName} | ${o.phone} | ${o.email}`,
    placeLine(o),
    '',
    ...itemLines(o),
    '',
    ...totalLines(o),
  ].join('\n');
  const intro = customerIntro(status, o, meta);
  const customerText = [
    `Namaste ${o.customerName},`,
    '',
    s.title,
    ...intro,
    '',
    `Order ID: ${o.orderId}`,
    `Payment status: ${pay}`,
    '',
    ...itemLines(o),
    '',
    ...totalLines(o),
    '',
    `Delivery to: ${placeLine(o)}`,
    '',
    'Questions? Just reply to this email.',
    '- Bivaay Studio',
  ].join('\n');
  return {
    admin: {
      to: adminAddress(env),
      replyTo: o.email,
      subject: `${s.admin}: ${o.orderId} - ${o.customerName} - ${inr(o.total)}`,
      text: adminText,
      html: html(`${s.admin}: ${o.orderId}`, s.color, s.badge, [`Payment: ${pay}`], o, meta.razorpayOrderId ? `Razorpay order: ${meta.razorpayOrderId}` : ''),
    },
    customer: {
      to: o.email,
      replyTo: adminAddress(env),
      subject: status === 'failed' ? `Payment failed for your Bivaay Studio order ${o.orderId}` : status === 'paid' ? `Order confirmed: ${o.orderId} - Bivaay Studio` : `Order received: ${o.orderId} - Bivaay Studio`,
      text: customerText,
      html: html(s.title, s.color, s.badge, intro, o, ''),
    },
  };
}

/**
 * Sends the shop owner's mail first and the customer's second. If the owner's mail cannot be sent this returns
 * false and the customer gets nothing, so the caller can retry later without the customer receiving it twice.
 * A failing customer mail (wrong address) never counts as a failure.
 */
export async function sendOrderMails(env, order, status, meta) {
  const mails = buildMails(env, order, status, meta);
  if (!(await sendMail(env, mails.admin))) return false;
  await sendMail(env, mails.customer);
  return true;
}
