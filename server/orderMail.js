import { adminAddress, esc, sendMail } from './mail.js';
import { siteUrl } from './productImage.js';

const inr = (n) => `Rs. ${Number(n).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const BRAND = '#17464A';
const INK = '#292B2A';
const MUTED = '#6B6F6E';
const LINE = '#E6E1D9';

const STATUS = {
  paid: { badge: 'PAID', color: '#1B6B3A', admin: 'PAID order', heading: 'New paid order', title: 'Order confirmed', pre: 'We have received your payment.' },
  pending: { badge: 'PAYMENT PENDING', color: '#9A6700', admin: 'New order (payment pending)', heading: 'New order, payment pending', title: 'Order received', pre: 'We have received your order.' },
  failed: { badge: 'PAYMENT FAILED', color: '#B3261E', admin: 'PAYMENT FAILED', heading: 'Payment failed', title: 'Your payment did not go through', pre: 'Your order was not placed.' },
};

const placeLine = (o) => [o.address, o.area, o.city, o.state].filter(Boolean).join(', ') + ` - ${o.pincode}`;
const showVariant = (i) => i.variant && i.variant !== 'Standard';

const itemLines = (o) =>
  o.items.map((i) => `${i.name}${showVariant(i) ? ` (${i.variant})` : ''} x${i.qty} = ${inr(i.price * i.qty)}${i.personalisationNote ? ` [Note: ${i.personalisationNote}]` : ''}`);

const totalLines = (o) => [
  `Subtotal: ${inr(o.subtotal)}`,
  ...(o.giftWrap ? [`Gift wrap (ribbon + handwritten card): ${o.wrapFee ? inr(o.wrapFee) : 'Free'}`] : []),
  ...(o.giftMessage ? [`Card message: ${o.giftMessage}`] : []),
  `Shipping: ${o.shippingFee ? inr(o.shippingFee) : 'Free'}`,
  `Total: ${inr(o.total)}`,
];

function paymentLine(status, { paymentId, reason }) {
  if (status === 'paid') return `PAID${paymentId ? ` (Payment ID: ${paymentId})` : ''}`;
  if (status === 'failed') return `FAILED${reason ? `: ${reason}` : ''}`;
  return 'PENDING (payment not collected yet)';
}

function customerIntro(status, o, { reason }) {
  if (status === 'paid') {
    return ['Thank you! We have received your payment and are getting your order ready.', 'We will email you the DTDC tracking details as soon as it ships (usually within 2 to 3 days).'];
  }
  if (status === 'failed') {
    return [
      `The payment for order ${o.orderId} did not go through${reason ? ` (${reason})` : ''}, so the order was not placed.`,
      'If any amount was debited, your bank usually returns it within 5 to 7 working days.',
      'Your cart is still saved on our website. You can open it and try the payment again whenever you like.',
    ];
  }
  return ['Thank you! Your order is in. Your payment is still pending, so we will contact you on your phone number or this email to complete it.'];
}

/* ---------- HTML. Table layout and inline styles, because that is what email apps understand. ---------- */

const font = "font-family:Helvetica,Arial,sans-serif";

function button(url, label) {
  return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:22px 0 6px"><tr><td bgcolor="${BRAND}" style="border-radius:8px">
<a href="${esc(url)}" style="${font};display:inline-block;padding:14px 28px;font-size:16px;font-weight:bold;color:#FFFFFF;text-decoration:none;border-radius:8px">${esc(label)}</a></td></tr></table>`;
}

function itemRow(o, i, env) {
  const img = i.imageUrl || `${siteUrl(env)}/api/product-image?id=${encodeURIComponent(i.productId)}`;
  const cell = `padding:14px 0;border-bottom:1px solid ${LINE}`;
  return `<tr>
<td width="76" valign="top" style="${cell}"><img src="${esc(img)}" width="64" height="64" alt="${esc(i.name)}" style="display:block;width:64px;height:64px;object-fit:cover;border-radius:8px;border:1px solid ${LINE};background:#F4F1EC"></td>
<td valign="top" style="${cell};padding-left:4px;${font};font-size:15px;line-height:1.45;color:${INK}"><b>${esc(i.name)} &times; ${i.qty}</b>${showVariant(i) ? `<br><span style="color:${MUTED};font-size:14px">${esc(i.variant)}</span>` : ''}${i.personalisationNote ? `<br><span style="color:${MUTED};font-size:13px">Note: ${esc(i.personalisationNote)}</span>` : ''}</td>
<td valign="top" align="right" style="${cell};${font};font-size:15px;font-weight:bold;color:${INK};white-space:nowrap;padding-left:10px">${esc(inr(i.price * i.qty))}</td></tr>`;
}

function totalsTable(o, payRow) {
  const row = (a, b, strong) =>
    `<tr><td style="padding:4px 0;${font};font-size:${strong ? 17 : 14}px;color:${strong ? INK : MUTED};${strong ? 'font-weight:bold;' : ''}">${a}</td><td align="right" style="padding:4px 0;${font};font-size:${strong ? 17 : 14}px;color:${INK};${strong ? 'font-weight:bold;' : ''}white-space:nowrap">${b}</td></tr>`;
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-top:12px">
${row('Subtotal', esc(inr(o.subtotal)))}${o.giftWrap ? row('Gift wrap', o.wrapFee ? esc(inr(o.wrapFee)) : 'Free') : ''}${row('Shipping', o.shippingFee ? esc(inr(o.shippingFee)) : 'Free')}
<tr><td colspan="2" style="border-top:1px solid ${LINE};font-size:0;line-height:0;height:8px">&nbsp;</td></tr>
${row('Total', esc(inr(o.total)), true)}${payRow ?? ''}</table>`;
}

const block = (title, bodyHtml) =>
  `<p style="margin:26px 0 6px;${font};font-size:13px;font-weight:bold;letter-spacing:.06em;text-transform:uppercase;color:${MUTED}">${esc(title)}</p>
<div style="${font};font-size:15px;line-height:1.55;color:${INK}">${bodyHtml}</div>`;

function layout({ env, preheader, title, badge, color, introLines, cta, o, payRow, details, footerNote }) {
  const site = siteUrl(env);
  return `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light dark"><meta name="supported-color-schemes" content="light dark"><title>${esc(title)}</title></head>
<body style="margin:0;padding:0;background:#F4F1EC">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;mso-hide:all">${esc(preheader)}&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#F4F1EC"><tr><td align="center" style="padding:20px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:600px" bgcolor="#FFFFFF"><tr><td style="padding:28px 26px;background:#FFFFFF;border-radius:12px">
<table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>
<td><img src="${esc(site)}/images/logo.jpg" width="40" height="40" alt="" style="display:block;border-radius:20px"></td>
<td style="padding-left:10px;${font};font-size:20px;font-weight:bold;color:${BRAND}">Bivaay Studio</td></tr></table>
<h1 style="margin:26px 0 10px;${font};font-size:28px;line-height:1.2;color:${INK}">${esc(title)}</h1>
<p style="margin:0 0 14px"><span style="display:inline-block;background:${color};color:#FFFFFF;${font};font-size:12px;font-weight:bold;letter-spacing:.05em;padding:4px 12px;border-radius:12px">${esc(badge)}</span>
<span style="${font};font-size:13px;color:${MUTED};padding-left:8px">Order ${esc(o.orderId)} &middot; ${esc(o.createdAt)}</span></p>
${introLines.map((l) => `<p style="margin:0 0 10px;${font};font-size:16px;line-height:1.55;color:${INK}">${esc(l)}</p>`).join('')}
${cta ? button(cta.url, cta.label) : ''}
<p style="margin:30px 0 0;${font};font-size:22px;font-weight:bold;color:${INK}">Order summary</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-top:8px;border-top:1px solid ${LINE}">${o.items.map((i) => itemRow(o, i, env)).join('')}</table>
${totalsTable(o, payRow)}
${o.giftMessage ? block('Card message', esc(o.giftMessage)) : ''}
${details}
<p style="margin:30px 0 0;padding-top:18px;border-top:1px solid ${LINE};${font};font-size:13px;line-height:1.6;color:${MUTED}">${footerNote}<br>Bivaay Studio &middot; <a href="${esc(site)}" style="color:${BRAND}">${esc(site.replace(/^https?:\/\//, ''))}</a></p>
</td></tr></table></td></tr></table></body></html>`;
}

const payRowFor = (status, meta) => {
  const text = status === 'paid' ? `Paid online${meta.paymentId ? ` &middot; ${esc(meta.paymentId)}` : ''}` : status === 'failed' ? 'Payment failed' : 'Payment pending';
  return `<tr><td colspan="2" style="padding:6px 0 0;${font};font-size:13px;color:${MUTED}">${text}</td></tr>`;
};

function customerHtml(env, o, status, meta, intro) {
  const s = STATUS[status];
  return layout({
    env, o, title: s.title, badge: s.badge, color: s.color, introLines: intro, preheader: `${s.pre} Order ${o.orderId}`,
    cta: { url: siteUrl(env), label: status === 'failed' ? 'Try again on our store' : 'Visit our store' },
    payRow: payRowFor(status, meta),
    details: block('Delivery address', `${esc(o.customerName)}<br>${esc(placeLine(o))}<br>${esc(o.phone)}`),
    footerNote: `Questions? Just reply to this email and it reaches us.<br>Our emails can land in Spam or Promotions the first time. If you find one there, mark it &ldquo;Not spam&rdquo; and add us to your contacts.`,
  });
}

function adminHtml(env, o, status, meta) {
  const s = STATUS[status];
  const next = status === 'paid' ? 'Pack the order and hand it to DTDC. Then press Reply on this email to send the customer the DTDC tracking ID.' : status === 'failed' ? 'Nothing to pack. The customer was told the payment failed and can try again.' : 'Payment is not collected yet. Contact the customer to complete it.';
  return layout({
    env, o, title: s.heading, badge: s.badge, color: s.color, preheader: `${o.customerName} · ${inr(o.total)}`,
    introLines: [next],
    cta: null,
    payRow: payRowFor(status, meta),
    details:
      block('Customer', `<b>${esc(o.customerName)}</b><br><a href="tel:+91${esc(o.phone)}" style="color:${BRAND}">${esc(o.phone)}</a><br><a href="mailto:${esc(o.email)}" style="color:${BRAND}">${esc(o.email)}</a>`) +
      block('Deliver to', esc(placeLine(o))) +
      (meta.razorpayOrderId ? block('Razorpay', `Order ${esc(meta.razorpayOrderId)}${meta.paymentId ? `<br>Payment ${esc(meta.paymentId)}` : ''}`) : ''),
    footerNote: 'Reply to this email to write to the customer.',
  });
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
    '',
    'Reply to this email to write to the customer (for example to send the DTDC tracking ID).',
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
      html: adminHtml(env, o, status, meta),
    },
    customer: {
      to: o.email,
      replyTo: adminAddress(env),
      subject: status === 'failed' ? `Payment failed for your Bivaay Studio order ${o.orderId}` : status === 'paid' ? `Order confirmed: ${o.orderId} - Bivaay Studio` : `Order received: ${o.orderId} - Bivaay Studio`,
      text: customerText,
      html: customerHtml(env, o, status, meta, intro),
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
  // Only a successful payment emails the customer, so nobody can use the shop to mail a stranger.
  if (status === 'paid') await sendMail(env, mails.customer);
  return true;
}
