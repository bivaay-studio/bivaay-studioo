import { checkoutConfig, contact, createOrder, razorpayWebhook, verifyPayment } from './checkout.js';
import { lookupPin } from './pincode.js';
import { review } from './review.js';

const POST = { '/api/checkout': createOrder, '/api/verify-payment': verifyPayment, '/api/contact': contact, '/api/review': review };

export const devApi = (env) => {
  const use = (server) => {
    server.middlewares.use(async (req, res, next) => {
      const [path, query = ''] = req.url.split('?');
      const webhook = path === '/api/razorpay-webhook';
      const pincode = path === '/api/pincode';
      if (!POST[path] && !webhook && !pincode) return next();
      const send = ({ status, json }) => {
        res.writeHead(status, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify(json));
      };
      if (req.method === 'GET' && path === '/api/checkout') return send(checkoutConfig(env));
      if (req.method === 'GET' && pincode) return send(await lookupPin(new URLSearchParams(query).get('pin')));
      if (req.method !== 'POST') return send({ status: 405, json: { ok: false } });
      try {
        let raw = '';
        for await (const chunk of req) {
          raw += chunk;
          if (raw.length > 100000) return send({ status: 413, json: { ok: false } });
        }
        send(webhook ? await razorpayWebhook(raw, req.headers['x-razorpay-signature'], env) : await POST[path](JSON.parse(raw), env));
      } catch {
        send({ status: 400, json: { ok: false, error: 'Bad request' } });
      }
    });
  };
  return { name: 'dev-api', configureServer: use, configurePreviewServer: use };
};
