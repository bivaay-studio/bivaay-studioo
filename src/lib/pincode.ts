import { api } from './api';

export interface PinInfo {
  state: string;
  district: string;
  places: string[];
}

export type PinLookup =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'found'; info: PinInfo }
  | { status: 'notfound' }
  | { status: 'unavailable' };

/** Asks our own /api/pincode (free India Post data). Any problem just means "fill it in yourself", never an error. */
export async function lookupPin(pin: string): Promise<PinLookup> {
  try {
    const res = await api<{ found: boolean; unavailable?: boolean; state: string; district: string; places: string[] }>(`/api/pincode?pin=${pin}`);
    if (res.found) return { status: 'found', info: { state: res.state, district: res.district, places: res.places } };
    return { status: res.unavailable ? 'unavailable' : 'notfound' };
  } catch {
    return { status: 'unavailable' };
  }
}
