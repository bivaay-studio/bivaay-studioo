import { useEffect, useState, type FormEvent } from 'react';
import { totalsFor } from '../../shared/catalog.js';
import { StudioImage } from '../components/StudioImage';
import { Field, GiftWrapToggle, Loader, primaryButton, QtyStepper, Totals } from '../components/ui';
import { api } from '../lib/api';
import { placeOrder } from '../lib/checkout';
import { rupees } from '../lib/format';
import { useStored } from '../lib/hooks';
import type { CartItem, OrderConfirmation } from '../types';

interface CheckoutPageProps {
  items: CartItem[];
  giftWrap: boolean;
  onGiftWrapChange: (v: boolean) => void;
  onUpdateQty: (key: string, delta: number) => void;
  onPlaced: (order: OrderConfirmation) => void;
  onShop: () => void;
}

const EMPTY = { name: '', phone: '', email: '', address: '', city: '', pincode: '', giftMessage: '' };
const session = () => sessionStorage;

export function CheckoutPage({ items, giftWrap, onGiftWrapChange, onUpdateQty, onPlaced, onShop }: CheckoutPageProps) {
  const [form, setForm] = useStored('bivaay_studio_checkout_v1', EMPTY, session);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [online, setOnline] = useState(false);

  useEffect(() => {
    api<{ paymentsEnabled: boolean }>('/api/checkout').then((c) => setOnline(c.paymentsEnabled), () => {});
  }, []);

  if (!items.length) {
    return (
      <div className="max-w-md mx-auto px-4 py-20 flex flex-col items-center text-center gap-4">
        <h1 className="font-headline text-headline-lg text-primary">Cart abhi khaali hai</h1>
        <button type="button" onClick={onShop} className={primaryButton}>Gifts dekhein</button>
      </div>
    );
  }

  const totals = totalsFor(items, giftWrap);
  const bind = (key: keyof typeof EMPTY) => ({
    id: `checkout-${key}`,
    value: form[key],
    onChange: (e: { target: { value: string } }) => setForm((f) => ({ ...f, [key]: e.target.value })),
  });

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    const { giftMessage, ...customer } = form;
    try {
      onPlaced(await placeOrder({
        customer,
        giftWrap,
        giftMessage,
        items: items.map(({ productId, variant, qty, personalisationNote }) => ({ productId, variant, qty, personalisationNote })),
      }));
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const card = 'rounded-xl border border-outline bg-surface-container-low p-4 sm:p-6';

  return (
    <div className="max-w-[1100px] mx-auto px-4 sm:px-6 py-6 sm:py-10">
      {busy && <Loader overlay label={online ? 'Payment shuru ho raha hai...' : 'Order place ho raha hai...'} />}
      <h1 className="font-headline text-headline-lg text-primary mb-6">Checkout</h1>
      <form onSubmit={submit} className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <fieldset disabled={busy} className={`${card} lg:col-span-7 min-w-0 flex flex-col gap-4`}>
          <h2 className="font-headline text-title-lg text-primary">Delivery details</h2>
          <Field label="Aapka Naam" required autoComplete="name" maxLength={100} {...bind('name')} />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Mobile Number" type="tel" required autoComplete="tel" inputMode="tel" pattern="(\+?91[\s\-]?|0)?[6-9][0-9]{4}[\s\-]?[0-9]{5}" title="10 digit mobile number" placeholder="10 digit mobile number" {...bind('phone')} />
            <Field label="Email" type="email" required autoComplete="email" placeholder="you@example.com" {...bind('email')} />
          </div>
          <Field label="Delivery Address" required autoComplete="street-address" maxLength={300} placeholder="House / Street / Landmark" {...bind('address')} />
          <div className="grid grid-cols-2 gap-3">
            <Field label="City" required autoComplete="address-level2" maxLength={80} {...bind('city')} />
            <Field label="PIN Code" required autoComplete="postal-code" inputMode="numeric" pattern="[1-9][0-9]{5}" title="6 digit PIN code" maxLength={6} {...bind('pincode')} />
          </div>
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
            {online ? 'Secure payment Razorpay se.' : 'Abhi online payment nahi le rahe. Order ke baad hum payment ke liye contact karenge.'}
          </p>
        </aside>
      </form>
    </div>
  );
}
