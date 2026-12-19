import { useEffect, useRef, useState, type FormEvent } from 'react';
import { totalsFor } from '../../shared/catalog.js';
import { STATES, stateFitsPin } from '../../shared/india.js';
import { emailSuggestion, isEmail, isPincode, normalizePhone } from '../../shared/validate.js';
import { StudioImage } from '../components/StudioImage';
import { Field, GiftWrapToggle, Loader, primaryButton, QtyStepper, SelectField, Totals } from '../components/ui';
import { api } from '../lib/api';
import { placeOrder } from '../lib/checkout';
import { rupees } from '../lib/format';
import { useStored } from '../lib/hooks';
import { lookupPin, type PinInfo, type PinLookup } from '../lib/pincode';
import type { CartItem, OrderConfirmation } from '../types';

interface CheckoutPageProps {
  items: CartItem[];
  giftWrap: boolean;
  onGiftWrapChange: (v: boolean) => void;
  onUpdateQty: (key: string, delta: number) => void;
  onPlaced: (order: OrderConfirmation) => void;
  onShop: () => void;
}

const EMPTY = { name: '', phone: '', email: '', address: '', pincode: '', area: '', city: '', state: '', giftMessage: '' };
type Form = typeof EMPTY;
type Errors = Partial<Record<keyof Form, string>>;
const session = () => sessionStorage;

/** Order of the fields on screen, so the first mistake can be focused. */
const ORDER: (keyof Form)[] = ['name', 'phone', 'email', 'address', 'pincode', 'state', 'city'];

function validate(f: Form): Errors {
  const e: Errors = {};
  if (f.name.trim().length < 2) e.name = 'Apna poora naam daalo.';
  if (!normalizePhone(f.phone)) e.phone = '10 digit ka sahi mobile number daalo (6, 7, 8 ya 9 se shuru hone wala).';
  if (!isEmail(f.email)) e.email = 'Sahi email address daalo, jaise name@gmail.com';
  if (f.address.trim().length < 5) e.address = 'Poora address daalo: ghar / street / landmark.';
  if (!isPincode(f.pincode)) e.pincode = '6 digit ka sahi PIN code daalo.';
  if (!f.state) e.state = 'State chuno.';
  if (!f.city.trim()) e.city = 'City ya town daalo. PIN se na mile to khud likh do.';
  return e;
}

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');

/** Heads-up only. These never stop the order: the customer knows their own address better than any database. */
function warnings(f: Form, lookup: PinLookup): { state?: string; city?: string } {
  if (!isPincode(f.pincode)) return {};
  if (lookup.status === 'found') {
    const { info } = lookup;
    const out: { state?: string; city?: string } = {};
    if (f.state && info.state && f.state !== info.state) out.state = `PIN ${f.pincode} ${info.state} ka hai. State ek baar check kar lo.`;
    const city = norm(f.city);
    if (city.length >= 3 && ![info.district, ...info.places].some((n) => norm(n) && (norm(n).includes(city) || city.includes(norm(n))))) {
      out.city = `PIN ${f.pincode} ${[info.district, info.state].filter(Boolean).join(', ')} ka hai. Agar aapko pakka pata hai to aise hi rehne do.`;
    }
    return out;
  }
  if (stateFitsPin(f.state, f.pincode) === false) return { state: `Ye PIN code is state ka nahi lagta. PIN aur state ek baar check kar lo.` };
  return {};
}

export function CheckoutPage({ items, giftWrap, onGiftWrapChange, onUpdateQty, onPlaced, onShop }: CheckoutPageProps) {
  const [stored, setForm] = useStored('bivaay_studio_checkout_v2', EMPTY, session);
  const form: Form = { ...EMPTY, ...stored };
  const formRef = useRef(form);
  formRef.current = form;

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [online, setOnline] = useState(false);
  const [touched, setTouched] = useState<Set<string>>(new Set());
  const [lookup, setLookup] = useState<PinLookup>({ status: 'idle' });
  /** What PIN lookup last filled in, so a later PIN can replace it but never overwrite something the customer typed. */
  const auto = useRef<Partial<Record<'state' | 'city' | 'area', string>>>({});

  useEffect(() => {
    api<{ paymentsEnabled: boolean }>('/api/checkout').then((c) => setOnline(c.paymentsEnabled), () => {});
  }, []);

  useEffect(() => {
    if (!isPincode(form.pincode)) {
      setLookup({ status: 'idle' });
      return;
    }
    let cancelled = false;
    setLookup({ status: 'loading' });
    const timer = setTimeout(async () => {
      const result = await lookupPin(form.pincode);
      if (cancelled) return;
      setLookup(result);
      if (result.status === 'found') fill(result.info);
    }, 250);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [form.pincode]);

  function fill(info: PinInfo) {
    const current = formRef.current;
    const next = { ...current };
    const put = (key: 'state' | 'city' | 'area', value: string) => {
      if (value && (!current[key] || current[key] === auto.current[key])) {
        next[key] = value;
        auto.current[key] = value;
      }
    };
    put('state', info.state);
    put('city', info.district || info.places[0] || '');
    put('area', info.places.length === 1 ? info.places[0] : '');
    setForm(next);
  }

  if (!items.length) {
    return (
      <div className="max-w-md mx-auto px-4 py-20 flex flex-col items-center text-center gap-4">
        <h1 className="font-headline text-headline-lg text-primary">Cart abhi khaali hai</h1>
        <button type="button" onClick={onShop} className={primaryButton}>Gifts dekhein</button>
      </div>
    );
  }

  const totals = totalsFor(items, giftWrap);
  const errors = validate(form);
  const shown = (key: keyof Form) => (touched.has(key) ? errors[key] : undefined);
  const warn = warnings(form, lookup);
  const suggestion = emailSuggestion(form.email);

  const bind = (key: keyof Form) => ({
    id: `checkout-${key}`,
    value: form[key],
    onChange: (e: { target: { value: string } }) => setForm((f) => ({ ...EMPTY, ...f, [key]: e.target.value })),
    onBlur: () => setTouched((t) => new Set(t).add(key)),
  });

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const first = ORDER.find((k) => errors[k]);
    if (first) {
      setTouched(new Set(Object.keys(EMPTY)));
      setError('Kuch details theek karni hain. Red mein dikh rahi hain.');
      document.getElementById(`checkout-${first}`)?.focus();
      return;
    }
    setBusy(true);
    setError('');
    try {
      onPlaced(await placeOrder({
        customer: {
          name: form.name.trim(), phone: normalizePhone(form.phone), email: form.email.trim(), address: form.address.trim(),
          area: form.area.trim(), city: form.city.trim(), state: form.state, pincode: form.pincode.trim(),
        },
        giftWrap,
        giftMessage: form.giftMessage,
        items: items.map(({ productId, variant, qty, personalisationNote }) => ({ productId, variant, qty, personalisationNote })),
      }));
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const pinHelp: { text: string; tone: 'info' | 'warn' | 'ok' } | null =
    lookup.status === 'loading' ? { text: 'PIN code check ho raha hai...', tone: 'info' }
    : lookup.status === 'found' ? { text: `✓ ${[lookup.info.district, lookup.info.state].filter(Boolean).join(', ')}. State aur city bhar di gayi hain, chaho to badal sakte ho.`, tone: 'ok' }
    : lookup.status === 'notfound' ? { text: 'Ye PIN hamare lookup mein nahi mila (naya ho sakta hai). Koi baat nahi, city aur state khud bhar do. Delivery ho jayegi.', tone: 'warn' }
    : lookup.status === 'unavailable' ? { text: 'PIN lookup abhi chal nahi raha. City aur state khud bhar do.', tone: 'warn' }
    : null;

  const places = lookup.status === 'found' ? lookup.info.places : [];
  const card = 'rounded-xl border border-outline bg-surface-container-low p-4 sm:p-6';

  return (
    <div className="max-w-[1100px] mx-auto px-4 sm:px-6 py-6 sm:py-10">
      {busy && <Loader overlay label={online ? 'Payment shuru ho raha hai...' : 'Order place ho raha hai...'} />}
      <h1 className="font-headline text-headline-lg text-primary mb-6">Checkout</h1>
      <form onSubmit={submit} noValidate className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <fieldset disabled={busy} className={`${card} lg:col-span-7 min-w-0 flex flex-col gap-4`}>
          <h2 className="font-headline text-title-lg text-primary">Delivery details</h2>
          <Field label="Aapka Naam" required autoComplete="name" maxLength={100} error={shown('name')} {...bind('name')} />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Mobile Number" type="tel" required autoComplete="tel" inputMode="tel" placeholder="10 digit mobile number" error={shown('phone')} {...bind('phone')} />
            <Field
              label="Email"
              type="email"
              required
              autoComplete="email"
              placeholder="you@example.com"
              error={shown('email')}
              tone="warn"
              help={suggestion && (
                <>
                  Kya aapka matlab <button type="button" className="underline font-semibold cursor-pointer" onClick={() => setForm((f) => ({ ...EMPTY, ...f, email: suggestion }))}>{suggestion}</button> hai?
                </>
              )}
              {...bind('email')}
            />
          </div>
          <Field label="Delivery Address" required autoComplete="street-address" maxLength={300} placeholder="House / Street / Landmark" error={shown('address')} {...bind('address')} />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field
              label="PIN Code"
              required
              autoComplete="postal-code"
              inputMode="numeric"
              maxLength={6}
              placeholder="6 digit PIN"
              error={shown('pincode')}
              help={pinHelp?.text}
              tone={pinHelp?.tone}
              {...bind('pincode')}
              onChange={(e) => setForm((f) => ({ ...EMPTY, ...f, pincode: e.target.value.replace(/\D/g, '').slice(0, 6) }))}
            />
            <SelectField label="State" required autoComplete="address-level1" error={shown('state')} help={warn.state} tone="warn" {...bind('state')}>
              <option value="">State chuno</option>
              {STATES.map((s) => <option key={s} value={s}>{s}</option>)}
            </SelectField>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="City / District" required autoComplete="address-level2" maxLength={80} list="checkout-city-list" error={shown('city')} help={warn.city} tone="warn" {...bind('city')} />
            <Field
              label="Area / Town (Optional)"
              maxLength={80}
              list="checkout-area-list"
              placeholder={places.length > 1 ? 'List se chuno ya khud likho' : 'Apna area ya town'}
              {...bind('area')}
            />
          </div>
          <datalist id="checkout-city-list">{lookup.status === 'found' && lookup.info.district && <option value={lookup.info.district} />}</datalist>
          <datalist id="checkout-area-list">{places.map((p) => <option key={p} value={p} />)}</datalist>
          {giftWrap && <Field label="Card pe kya likhein? (Optional)" maxLength={200} placeholder="Happy Birthday! Stay awesome." {...bind('giftMessage')} />}
        </fieldset>

        <aside className={`${card} lg:col-span-5 min-w-0 flex flex-col gap-4 lg:sticky lg:top-24`}>
          <h2 className="font-headline text-title-lg text-primary">Aapka order</h2>
          <fieldset disabled={busy} className="min-w-0 flex flex-col gap-4">
            {items.map((item) => (
              <div key={item.key} className="flex gap-3">
                <StudioImage src={item.image} alt={item.name} className="w-16 h-20 rounded-sm object-cover border border-outline shrink-0" />
                <div className="flex-1 min-w-0 flex flex-col gap-1">
                  <p className="font-title text-label-lg">{item.name}</p>
                  <p className="font-body text-body-sm text-on-surface-muted break-words">
                    {item.variant}
                    {item.personalisationNote && ` · "${item.personalisationNote}"`}
                  </p>
                  <div className="flex items-center justify-between gap-2">
                    <QtyStepper qty={item.qty} label={item.name} onChange={(d) => onUpdateQty(item.key, d)} />
                    <span className="font-title text-label-lg text-primary tabular-nums">{rupees(item.price * item.qty)}</span>
                  </div>
                </div>
              </div>
            ))}
            <GiftWrapToggle checked={giftWrap} onChange={onGiftWrapChange} fee={totalsFor(items, true).wrapFee} />
          </fieldset>
          <Totals {...totals} />
          {error && <p role="alert" className="rounded-md border border-error text-error bg-surface p-3 font-body text-body-sm">{error}</p>}
          <button type="submit" disabled={busy} className={primaryButton}>
            {busy ? 'Ek second...' : online ? `${rupees(totals.total)} pay karein` : 'Order place karein'}
          </button>
          <p className="font-body text-body-sm text-on-surface-muted text-center">
            {online ? 'Secure payment Razorpay se. Order ki confirmation email aapko bhej di jayegi.' : 'Abhi online payment nahi le rahe. Order ke baad hum payment ke liye contact karenge.'}
          </p>
        </aside>
      </form>
    </div>
  );
}
