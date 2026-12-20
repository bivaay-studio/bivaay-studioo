// npm run email:preview  ->  writes sample emails to ./email-preview/ . Open the .html files in your browser.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { buildMails } from '../server/orderMail.js';
import { totalsFor } from '../shared/catalog.js';

const pic = (name) => `data:image/jpeg;base64,${readFileSync(new URL(`../public/images/${name}`, import.meta.url)).toString('base64')}`;
const items = [
  { productId: 'a', name: 'Ocean Resin Art Coaster Set', variant: 'Standard', qty: 3, price: 349, giftPrice: 0, shippingPrice: 0, personalisationNote: '', imageUrl: pic('ocianart.jpg') },
  { productId: 'b', name: 'Mogra Glow Candle', variant: 'Large jar', qty: 1, price: 499, giftPrice: 0, shippingPrice: 0, personalisationNote: 'Name: Asha', imageUrl: pic('mograglowcandle.jpg') },
  { productId: 'c', name: 'Handmade Soap Bar', variant: 'Standard', qty: 2, price: 120, giftPrice: 0, shippingPrice: 0, personalisationNote: '', imageUrl: pic('soapbar.jpg') },
];
const order = {
  orderId: 'BIV-MJ4K2X9Q-A1F3', customerName: 'Asha Patil', phone: '9876543210', email: 'asha@example.com',
  address: '12 MG Road, Near City Mall', area: 'Camp', city: 'Pune', state: 'Maharashtra', pincode: '411001',
  giftWrap: true, giftMessage: 'Happy Birthday! Stay awesome.', items, ...totalsFor(items, true), createdAt: '20 Dec 2026',
};
const env = { GMAIL_USER: 'shop@gmail.com', ORDER_TO_EMAIL: 'owner@gmail.com' };
mkdirSync('email-preview', { recursive: true });
for (const [status, meta] of [['paid', { paymentId: 'pay_Qx12AbCdEf34', razorpayOrderId: 'order_Qx12AbCdEf' }], ['pending', {}], ['failed', { reason: 'Payment declined by bank' }]]) {
  const m = buildMails(env, order, status, meta);
  writeFileSync(`email-preview/customer-${status}.html`, m.customer.html);
  if (status !== 'pending') writeFileSync(`email-preview/admin-${status}.html`, m.admin.html);
}
console.log('Wrote email-preview/*.html');
