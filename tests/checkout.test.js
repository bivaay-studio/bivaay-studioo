import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { beforeEach, describe, it } from 'node:test';
import { checkoutConfig, createOrder, razorpayWebhook, verifyPayment } from '../server/checkout.js';
import { mailer } from '../server/mail.js';
import { lookupPin } from '../server/pincode.js';

const ENV = {
  VITE_FIREBASE_PROJECT_ID: 'p', VITE_FIREBASE_API_KEY: 'k',
  RAZORPAY_KEY_ID: 'rzp_test_x', RAZORPAY_KEY_SECRET: 'secret', RAZORPAY_WEBHOOK_SECRET: 'whsec',
  GMAIL_USER: 'shop@gmail.com', ORDER_TO_EMAIL: 'owner@gmail.com',
};
const hmac = (s, d) => crypto.createHmac('sha256', s).update(d).digest('hex');

// ---- fake outside world: Firestore products, Razorpay orders, Gmail ----
let rz, sent, mailDown;
const json = (body, status = 200) => new Response(JSON.stringify(body), { status });

beforeEach(() => {
  rz = new Map();
  sent = [];
  mailDown = false;
  mailer.transporter = { sendMail: async (m) => { if (mailDown) throw new Error('smtp down'); sent.push(m); } };
  globalThis.fetch = async (url, init = {}) => {
    url = String(url);
    if (url.includes('firestore.googleapis.com')) {
      return json({ documents: [{ name: 'x/products/p1', fields: { name: { stringValue: 'Resin Coaster' }, price: { integerValue: '500' }, options: { stringValue: '' }, available: { booleanValue: true }, giftPrice: { integerValue: '50' }, shippingPrice: { integerValue: '80' } } }] });
    }
    if (url.startsWith('https://api.razorpay.com/v1/orders')) {
      const path = url.replace('https://api.razorpay.com/v1/orders', '');
      if (init.method === 'POST') {
        const b = JSON.parse(init.body);
        const o = { id: `order_${rz.size + 1}`, status: 'created', ...b };
        rz.set(o.id, o);
        return json(o);
      }
      const o = rz.get(path.slice(1));
      if (!o) return json({ error: {} }, 400);
      if (init.method === 'PATCH') o.notes = JSON.parse(init.body).notes;
      return json(o);
    }
    throw new Error(`unexpected fetch ${url}`);
  };
});

const customer = { name: 'Asha Patil', phone: '+91 98765 43210', email: 'Asha@Example.com', address: '12 MG Road', area: 'Camp', city: 'Pune', state: 'Maharashtra', pincode: '411001' };
const cart = { customer, items: [{ productId: 'p1', variant: 'Standard', qty: 2 }], giftWrap: false };

const place = async (over = {}) => {
  const res = await createOrder({ ...cart, ...over }, ENV);
  assert.equal(res.status, 200, JSON.stringify(res.json));
  return res.json;
};
const paySig = (orderId, paymentId) => ({ razorpay_order_id: orderId, razorpay_payment_id: paymentId, razorpay_signature: hmac(ENV.RAZORPAY_KEY_SECRET, `${orderId}|${paymentId}`) });
const markPaid = (id) => { rz.get(id).status = 'paid'; };
const hook = (event, orderId, payment = {}) => {
  const raw = JSON.stringify({ event, payload: { order: { entity: { id: orderId } }, payment: { entity: { order_id: orderId, ...payment } } } });
  return razorpayWebhook(raw, hmac(ENV.RAZORPAY_WEBHOOK_SECRET, raw), ENV);
};
const to = (addr) => sent.filter((m) => m.to === addr);

describe('checkout validation', () => {
  for (const [label, patch, text] of [
    ['bad email', { email: 'asha@@gmail' }, /email/i],
    ['email without dot', { email: 'asha@gmail' }, /email/i],
    ['short mobile', { phone: '98765' }, /mobile/i],
    ['mobile starting with 5', { phone: '5876543210' }, /mobile/i],
    ['13 digit mobile', { phone: '9198765432109' }, /mobile/i],
    ['PIN starting with 0', { pincode: '011001' }, /PIN/],
    ['5 digit PIN', { pincode: '41100' }, /PIN/],
    ['missing city', { city: ' ' }, /City/],
    ['unknown state', { state: 'Narnia' }, /State/],
  ]) {
    it(`rejects ${label}`, async () => {
      const res = await createOrder({ ...cart, customer: { ...customer, ...patch } }, ENV);
      assert.equal(res.status, 400);
      assert.match(res.json.error, text);
    });
  }

  it('accepts +91 numbers, normalises email, maps state aliases', async () => {
    const res = await createOrder({ ...cart, customer: { ...customer, state: 'ORISSA' } }, ENV);
    assert.equal(res.json.order.phone, '9876543210');
    assert.equal(res.json.order.email, 'asha@example.com');
    assert.equal(res.json.order.state, 'Odisha');
  });

  it('prices come from the catalogue, not from the browser', async () => {
    const { order } = await place({ items: [{ productId: 'p1', variant: 'Standard', qty: 2, price: 1 }] });
    assert.equal(order.total, 1000 + 80);
  });

  it('sends no email while a payment is still to be made', async () => {
    await place();
    assert.equal(sent.length, 0);
  });
});

describe('successful payment', () => {
  it('emails owner and customer once, with PAID', async () => {
    const { order, payment } = await place();
    markPaid(payment.razorpayOrderId);
    const res = await verifyPayment(paySig(payment.razorpayOrderId, 'pay_1'), ENV);
    assert.equal(res.json.order.paymentStatus, 'paid');
    assert.equal(res.json.order.orderId, order.orderId);
    assert.equal(sent.length, 2);
    assert.match(to('owner@gmail.com')[0].subject, /^PAID order: BIV-/);
    assert.match(to('owner@gmail.com')[0].text, /PAID \(Payment ID: pay_1\)/);
    const mine = to('asha@example.com')[0];
    assert.match(mine.subject, /Order confirmed/);
    assert.ok(mine.text.includes(order.orderId) && mine.text.includes('Resin Coaster') && mine.text.includes('Rs. 1,080'));
    assert.ok(mine.html.includes('PAID'));
  });

  it('duplicate verify calls and the webhook do not send duplicate emails', async () => {
    const { payment } = await place();
    markPaid(payment.razorpayOrderId);
    await verifyPayment(paySig(payment.razorpayOrderId, 'pay_1'), ENV);
    await verifyPayment(paySig(payment.razorpayOrderId, 'pay_1'), ENV);
    const wh = await hook('order.paid', payment.razorpayOrderId, { id: 'pay_1' });
    assert.equal(wh.status, 200);
    assert.equal(sent.length, 2);
  });

  it('webhook first, browser second: still one set of emails', async () => {
    const { payment } = await place();
    markPaid(payment.razorpayOrderId);
    await hook('order.paid', payment.razorpayOrderId, { id: 'pay_1' });
    const res = await verifyPayment(paySig(payment.razorpayOrderId, 'pay_1'), ENV);
    assert.equal(res.json.order.paymentStatus, 'paid');
    assert.equal(sent.length, 2);
  });

  it('browser never comes back: webhook alone still sends both emails', async () => {
    const { payment } = await place();
    markPaid(payment.razorpayOrderId);
    await hook('order.paid', payment.razorpayOrderId, { id: 'pay_9' });
    assert.equal(sent.length, 2);
  });

  it('a mail outage does not lose the email: webhook retry delivers it', async () => {
    const { payment } = await place();
    markPaid(payment.razorpayOrderId);
    mailDown = true;
    const first = await hook('order.paid', payment.razorpayOrderId, { id: 'pay_1' });
    assert.equal(first.status, 500); // tells Razorpay to retry
    mailDown = false;
    const retry = await hook('order.paid', payment.razorpayOrderId, { id: 'pay_1' });
    assert.equal(retry.status, 200);
    assert.equal(sent.length, 2);
  });

  it('a mail outage never fails the customer\'s verified payment', async () => {
    const { payment } = await place();
    markPaid(payment.razorpayOrderId);
    mailDown = true;
    const res = await verifyPayment(paySig(payment.razorpayOrderId, 'pay_1'), ENV);
    assert.equal(res.json.order.paymentStatus, 'paid');
  });

  it('signature valid but Razorpay has not marked it paid yet: verifying, no email', async () => {
    const { payment } = await place();
    const res = await verifyPayment(paySig(payment.razorpayOrderId, 'pay_1'), ENV);
    assert.equal(res.json.order.paymentStatus, 'verifying');
    assert.equal(sent.length, 0);
  });
});

describe('forged or broken payment reports', () => {
  it('rejects a wrong signature and sends nothing', async () => {
    const { payment } = await place();
    markPaid(payment.razorpayOrderId);
    const res = await verifyPayment({ ...paySig(payment.razorpayOrderId, 'pay_1'), razorpay_signature: 'nope' }, ENV);
    assert.equal(res.status, 400);
    assert.equal(sent.length, 0);
  });

  it('a signature for another payment id does not work', async () => {
    const { payment } = await place();
    markPaid(payment.razorpayOrderId);
    const sig = paySig(payment.razorpayOrderId, 'pay_1');
    const res = await verifyPayment({ ...sig, razorpay_payment_id: 'pay_2' }, ENV);
    assert.equal(res.status, 400);
  });

  it('webhook with a bad signature is refused', async () => {
    const res = await razorpayWebhook('{"event":"order.paid"}', 'bad', ENV);
    assert.equal(res.status, 400);
    assert.equal(sent.length, 0);
  });

  it('webhook for an order this shop did not create is ignored', async () => {
    rz.set('order_x', { id: 'order_x', status: 'paid', notes: {} });
    const res = await hook('order.paid', 'order_x', { id: 'pay_1' });
    assert.equal(res.status, 200);
    assert.equal(sent.length, 0);
  });
});

describe('failed payment', () => {
  it('emails owner and customer with PAYMENT FAILED, once, even for repeated failures', async () => {
    const { payment } = await place();
    const id = payment.razorpayOrderId;
    await hook('payment.failed', id, { id: 'pay_f1', error_description: 'Payment declined by bank' });
    await hook('payment.failed', id, { id: 'pay_f2', error_description: 'Payment declined by bank' });
    assert.equal(sent.length, 2);
    assert.match(to('owner@gmail.com')[0].subject, /^PAYMENT FAILED: BIV-/);
    assert.match(to('asha@example.com')[0].text, /did not go through|failed/);
    assert.match(to('asha@example.com')[0].text, /declined by bank/);
    assert.ok(!to('asha@example.com')[0].subject.includes('confirmed'));
  });

  it('fail then retry succeeds: customer gets the failed mail, then the PAID confirmation', async () => {
    const { payment } = await place();
    const id = payment.razorpayOrderId;
    await hook('payment.failed', id, { id: 'pay_f1' });
    markPaid(id);
    await verifyPayment(paySig(id, 'pay_2'), ENV);
    assert.equal(sent.length, 4);
    assert.match(to('asha@example.com')[1].subject, /Order confirmed/);
  });

  it('a late "failed" event after the order is already paid sends nothing', async () => {
    const { payment } = await place();
    const id = payment.razorpayOrderId;
    markPaid(id);
    await verifyPayment(paySig(id, 'pay_2'), ENV);
    await hook('payment.failed', id, { id: 'pay_f1' });
    assert.equal(sent.length, 2);
  });
});

describe('cancelled payment', () => {
  it('closing the Razorpay window creates no emails and no paid order', async () => {
    const { payment } = await place();
    assert.equal(rz.get(payment.razorpayOrderId).status, 'created');
    assert.equal(sent.length, 0);
  });
});

describe('Razorpay rejects the request', () => {
  it('wrong keys: 401 with a clear message, no emails', async () => {
    const real = globalThis.fetch;
    globalThis.fetch = async (url, init) => (String(url).startsWith('https://api.razorpay.com') ? json({ error: { description: 'Authentication failed' } }, 401) : real(url, init));
    const res = await createOrder(cart, ENV);
    assert.equal(res.status, 401);
    assert.equal(sent.length, 0);
  });
  it('other Razorpay errors: 500', async () => {
    const real = globalThis.fetch;
    globalThis.fetch = async (url, init) => (String(url).startsWith('https://api.razorpay.com') ? json({ error: {} }, 400) : real(url, init));
    assert.equal((await createOrder(cart, ENV)).status, 500);
  });
});

describe('payments not set up yet', () => {
  const env = { ...ENV, RAZORPAY_KEY_ID: '', RAZORPAY_KEY_SECRET: '' };
  it('emails owner and customer "payment pending"', async () => {
    const res = await createOrder(cart, env);
    assert.equal(res.json.order.paymentStatus, 'pending');
    assert.equal(sent.length, 2);
    assert.match(to('asha@example.com')[0].text, /PENDING/);
  });
  it('fails the order (and mails nobody) if the owner cannot be emailed', async () => {
    mailDown = true;
    const res = await createOrder(cart, env);
    assert.equal(res.status, 502);
    assert.equal(sent.length, 0);
  });
  it('reports payments as disabled', () => assert.equal(checkoutConfig(env).json.paymentsEnabled, false));
});

describe('email content safety', () => {
  it('HTML-escapes what customers type', async () => {
    const { payment } = await place({ customer: { ...customer, name: 'Bob <script>alert(1)</script>' } });
    markPaid(payment.razorpayOrderId);
    await verifyPayment(paySig(payment.razorpayOrderId, 'pay_1'), ENV);
    for (const m of sent) assert.ok(!m.html.includes('<script>'));
  });
});

describe('PIN code lookup', () => {
  const stub = (handlers) => async (url) => handlers(String(url));
  const post = [{ Status: 'Success', PostOffice: [{ Name: 'Pune City', District: 'Pune', State: 'Maharashtra' }, { Name: 'Camp', District: 'Pune', State: 'Maharashtra' }] }];

  it('returns state, district and areas', async () => {
    const r = await lookupPin('411001', stub(() => json(post)));
    assert.deepEqual(r.json, { ok: true, found: true, pincode: '411001', state: 'Maharashtra', district: 'Pune', places: ['Pune City', 'Camp'] });
  });
  it('rejects a malformed PIN', async () => assert.equal((await lookupPin('12', stub(() => json(post)))).status, 400));
  it('says "not found" for an unknown PIN, without asking the second service', async () => {
    let calls = 0;
    const r = await lookupPin('999999', stub(() => { calls++; return json([{ Status: 'Error', PostOffice: null }]); }));
    assert.deepEqual(r.json, { ok: true, found: false, unavailable: false });
    assert.equal(calls, 1);
  });
  it('falls back to the second service when the first is down', async () => {
    const r = await lookupPin('411001', stub((u) => (u.includes('postalpincode') ? json({}, 503) : json({ places: [{ 'place name': 'Pune', state: 'Maharashtra' }] }))));
    assert.equal(r.json.found, true);
    assert.equal(r.json.state, 'Maharashtra');
  });
  it('marks lookup unavailable when both are down, so the form falls back to manual entry', async () => {
    const r = await lookupPin('411001', stub(() => { throw new Error('offline'); }));
    assert.deepEqual(r.json, { ok: true, found: false, unavailable: true });
  });
  it('maps old/odd state spellings to the fixed state list', async () => {
    const r = await lookupPin('751001', stub(() => json([{ Status: 'Success', PostOffice: [{ Name: 'Bhubaneswar', District: 'Khordha', State: 'Orissa' }] }])));
    assert.equal(r.json.state, 'Odisha');
  });
});

