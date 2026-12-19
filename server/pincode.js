import { canonState, STATES } from '../shared/india.js';
import { isPincode } from '../shared/validate.js';

const get = async (url, fetchImpl) => {
  const res = await fetchImpl(url, { signal: AbortSignal.timeout(4500), headers: { Accept: 'application/json' } });
  if (res.status === 404) return { missing: true };
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return { json: await res.json() };
};

// Free community API over India Post data. No key, but also no promise that it is always up.
async function fromIndiaPost(pin, fetchImpl) {
  const { json, missing } = await get(`https://api.postalpincode.in/pincode/${pin}`, fetchImpl);
  if (missing) return null;
  const first = Array.isArray(json) ? json[0] : null;
  if (!first) throw new Error('Unexpected response');
  const offices = first.Status === 'Success' && Array.isArray(first.PostOffice) ? first.PostOffice : [];
  if (!offices.length) return null;
  return {
    state: canonState(offices[0].State),
    district: String(offices[0].District ?? '').trim(),
    places: [...new Set(offices.map((o) => String(o.Name ?? '').trim()).filter(Boolean))],
  };
}

// Second free source, only asked when the first one is down.
async function fromZippopotam(pin, fetchImpl) {
  const { json, missing } = await get(`https://api.zippopotam.us/in/${pin}`, fetchImpl);
  if (missing) return null;
  const places = Array.isArray(json?.places) ? json.places : [];
  if (!places.length) return null;
  return {
    state: canonState(places[0].state),
    district: '',
    places: [...new Set(places.map((p) => String(p['place name'] ?? '').trim()).filter(Boolean))],
  };
}

/**
 * Looks a PIN code up. Never decides whether the customer can order: the form stays fully editable, so a
 * missing or new PIN, or both services being down, only means "please type it yourself".
 */
export async function lookupPin(pin, fetchImpl = fetch) {
  const code = String(pin ?? '').trim();
  if (!isPincode(code)) return { status: 400, json: { ok: false, error: '6 digit ka sahi PIN code daalo.' } };
  let unavailable = true;
  for (const provider of [fromIndiaPost, fromZippopotam]) {
    try {
      const found = await provider(code, fetchImpl);
      unavailable = false;
      if (found) return { status: 200, json: { ok: true, found: true, pincode: code, ...found } };
      break; // A real "no such PIN" answer from the first source is enough.
    } catch {
      /* try the next source */
    }
  }
  return { status: 200, json: { ok: true, found: false, unavailable } };
}

export { STATES };
