// Spam protection: Turnstile check plus a best-effort limit. Counts are kept in memory, so they are per server instance.
const hits = new Map();

export function limited(key, max, windowMs, now = Date.now()) {
  const list = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  const over = list.length >= max;
  if (!over) list.push(now);
  if (hits.size > 5000) hits.clear();
  hits.set(key, list);
  return over;
}

async function human(secret, token, ip) {
  if (!token) return false;
  try {
    const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      body: new URLSearchParams({ secret, response: String(token), remoteip: ip }),
      signal: AbortSignal.timeout(8000),
    });
    return (await res.json()).success === true;
  } catch (e) {
    console.error('Turnstile check failed:', e.message);
    return false;
  }
}

/** Returns true if the request may continue; otherwise it has already been answered. */
export async function guard(req, res, name, perHour, perDay) {
  const ip = String(req.headers['x-real-ip'] || req.headers['x-forwarded-for'] || '').split(',')[0].trim();
  const stop = (status, error) => (res.status(status).json({ ok: false, error }), false);
  const busy = () => stop(429, 'Bahut zyada requests aa gayi. Thodi der baad try karo ya WhatsApp karo.');
  if (limited(`${name}:${ip}`, perHour, 3600000)) return busy();
  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (secret && !(await human(secret, req.headers['x-turnstile-token'], ip))) return stop(403, 'Security check fail hua. Page refresh karke dobara try karo.');
  if (perDay && limited(`${name}:all`, perDay, 86400000)) return busy();
  return true;
}
