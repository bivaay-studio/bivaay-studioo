import type { InputHTMLAttributes, ReactNode, SelectHTMLAttributes } from 'react';
import { MAX_QTY, totalsFor } from '../../shared/catalog.js';
import { STUDIO_IMAGES } from '../data/studioData';
import { rupees } from '../lib/format';
import { Icon } from './Icon';

export const fieldClass =
  'w-full min-w-0 px-4 py-2.5 rounded-md border border-outline bg-surface font-body text-body-md text-on-surface focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary';

export const primaryButton =
  'inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full bg-primary text-on-primary font-label text-label-lg hover:bg-on-primary-container transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-wait';

export { Icon };

/** Same loader as the admin: a spinning ring around the studio logo. `overlay` covers the whole screen. */
export const Loader = ({ label = 'Loading...', overlay = false }: { label?: string; overlay?: boolean }) => (
  <div role="status" aria-live="polite" className={`flex flex-col items-center justify-center gap-3 ${overlay ? 'fixed inset-0 z-[70] bg-white/80' : 'py-16'}`}>
    <div className="relative h-20 w-20">
      <div className="absolute inset-0 animate-spin rounded-full border-4 border-outline border-t-primary" />
      <img src={STUDIO_IMAGES.logoEmblem} alt="Bivaay Studio" className="absolute inset-2 h-16 w-16 animate-pulse rounded-full object-cover" />
    </div>
    <span className="font-label text-label-lg text-primary">{label}</span>
  </div>
);

/** Shown when the first load of products/categories failed. It keeps retrying by itself. */
export const LoadError = ({ onRetry }: { onRetry: () => void }) => (
  <div role="alert" className="py-12 px-6 rounded-xl border border-outline bg-surface-container-low text-center flex flex-col items-center gap-4">
    <Icon name="cloud_off" className="text-headline-lg text-secondary" />
    <div className="flex flex-col gap-1">
      <h3 className="font-headline text-headline-md text-primary">Gifts abhi load nahi ho paaye</h3>
      <p className="font-body text-body-md text-on-surface-muted max-w-md mx-auto">Internet check karo. Hum apne aap dobara try kar rahe hain.</p>
    </div>
    <button type="button" onClick={onRetry} className={primaryButton}>Dobara try karo</button>
  </div>
);

interface FieldExtras {
  label: string;
  id: string;
  /** Red message under the field. */
  error?: string;
  /** Neutral or amber helper line under the field. `tone="warn"` for a heads-up that does not block anything. */
  help?: ReactNode;
  tone?: 'info' | 'warn' | 'ok';
}

const TONES = { info: 'text-on-surface-muted', warn: 'text-amber-700', ok: 'text-green-700' } as const;

function Under({ id, error, help, tone = 'info' }: Pick<FieldExtras, 'id' | 'error' | 'help' | 'tone'>) {
  if (error) return <p id={`${id}-msg`} role="alert" className="font-body text-body-sm text-error">{error}</p>;
  if (help) return <p id={`${id}-msg`} className={`font-body text-body-sm ${TONES[tone]}`}>{help}</p>;
  return null;
}

const invalid = (error?: string) => (error ? 'border-error focus:border-error focus:ring-error' : '');

export const Field = ({ label, id, error, help, tone, list, ...input }: InputHTMLAttributes<HTMLInputElement> & FieldExtras) => (
  <div className="flex flex-col gap-1 min-w-0">
    <label htmlFor={id} className="font-label text-label-lg text-on-surface">
      {label}
    </label>
    <input id={id} name={id} list={list} aria-invalid={Boolean(error)} aria-describedby={error || help ? `${id}-msg` : undefined} className={`${fieldClass} ${invalid(error)}`} {...input} />
    <Under id={id} error={error} help={help} tone={tone} />
  </div>
);

export const SelectField = ({ label, id, error, help, tone, children, ...select }: SelectHTMLAttributes<HTMLSelectElement> & FieldExtras) => (
  <div className="flex flex-col gap-1 min-w-0">
    <label htmlFor={id} className="font-label text-label-lg text-on-surface">
      {label}
    </label>
    <select id={id} name={id} aria-invalid={Boolean(error)} aria-describedby={error || help ? `${id}-msg` : undefined} className={`${fieldClass} ${invalid(error)}`} {...select}>
      {children}
    </select>
    <Under id={id} error={error} help={help} tone={tone} />
  </div>
);

export function QtyStepper({ qty, label, onChange }: { qty: number; label: string; onChange: (delta: number) => void }) {
  const button = 'w-9 h-9 flex items-center justify-center text-on-surface hover:text-primary cursor-pointer disabled:opacity-30';
  return (
    <div className="inline-flex items-center border border-outline rounded-full shrink-0">
      <button type="button" className={button} onClick={() => onChange(-1)} aria-label={`Decrease quantity of ${label}`}>
        −
      </button>
      <span className="min-w-6 text-center font-label text-label-lg tabular-nums">{qty}</span>
      <button type="button" className={button} disabled={qty >= MAX_QTY} onClick={() => onChange(1)} aria-label={`Increase quantity of ${label}`}>
        +
      </button>
    </div>
  );
}

export function Totals({ subtotal, shippingFee, wrapFee, total }: ReturnType<typeof totalsFor>) {
  const rows = [
    ['Subtotal', rupees(subtotal)],
    ...(wrapFee ? [['Gift wrap', rupees(wrapFee)]] : []),
    ['Shipping', shippingFee ? rupees(shippingFee) : 'Free'],
  ];
  return (
    <dl className="flex flex-col gap-1 text-body-sm text-on-surface-muted">
      {rows.map(([label, value]) => (
        <div key={label} className="flex justify-between">
          <dt>{label}</dt>
          <dd className="tabular-nums text-on-surface">{value}</dd>
        </div>
      ))}
      <div className="flex justify-between pt-2 border-t border-outline">
        <dt className="font-title text-title-md text-on-surface">Total</dt>
        <dd className="font-title text-title-lg text-primary tabular-nums">{rupees(total)}</dd>
      </div>
    </dl>
  );
}

export const GiftWrapToggle = ({ checked, onChange, fee }: { checked: boolean; onChange: (v: boolean) => void; fee: number }) => (
  <label className="flex items-center justify-between gap-2 cursor-pointer">
    <span className="flex items-center gap-2 font-body text-body-sm text-on-surface">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="accent-primary w-4 h-4 shrink-0" />
      Bivaay ribbon wrap + handwritten card
    </span>
    <span className="font-label text-label-sm text-on-surface-muted tabular-nums shrink-0">{fee ? `+${rupees(fee)}` : 'Free'}</span>
  </label>
);
