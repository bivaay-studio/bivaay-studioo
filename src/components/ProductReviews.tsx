import { useRef, useState } from 'react';
import { timeAgo } from '../lib/format';
import { useProductReviews } from '../lib/live';
import { REVIEW_LIMITS, submitReview } from '../lib/reviews';
import type { Product } from '../types';
import { Icon } from './ui';

const GOLD = 'text-antique-gold';
const field =
  'w-full min-w-0 px-5 py-3 rounded-full bg-surface border border-outline font-body text-body-md text-on-surface placeholder:text-on-surface-muted/70 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary';

function Stars({ value, size = 'text-title-md' }: { value: number; size?: string }) {
  return (
    <span className="inline-flex items-center" role="img" aria-label={`${value} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Icon key={n} name="star" filled={n <= Math.round(value)} className={`${size} ${GOLD}`} />
      ))}
    </span>
  );
}

/** Small "4.9 ★ (12 reviews)" line for under the product title. Renders nothing until there is a review. */
export function RatingLine({ productId }: { productId: string }) {
  const { count, average } = useProductReviews(productId);
  if (!count) return null;
  return (
    <a href="#reviews" onClick={(e) => { e.preventDefault(); document.getElementById('reviews')?.scrollIntoView({ behavior: 'smooth' }); }} className="inline-flex w-fit items-center gap-2 font-body text-body-sm text-on-surface-muted hover:text-primary">
      <Stars value={average} size="text-title-lg" />
      <span className="font-semibold text-on-surface tabular-nums">{average.toFixed(1)}</span>
      <span>({count} {count === 1 ? 'review' : 'reviews'})</span>
    </a>
  );
}

export function ProductReviews({ product }: { product: Product }) {
  const { reviews, count, average, counts } = useProductReviews(product.id);

  const [rating, setRating] = useState(5);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [text, setText] = useState('');
  const [trap, setTrap] = useState(''); // honeypot: real people never fill this
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [thanks, setThanks] = useState(false);
  const lastSent = useRef(0);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!name.trim()) return setError('Apna naam likho.');
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return setError('Sahi email address daalo.');
    if (text.trim().length < REVIEW_LIMITS.minText) return setError('Review thoda detail mein likho.');
    if (Date.now() - lastSent.current < 15_000) return setError('Thoda ruko, phir dobara try karo.');
    setBusy(true);
    try {
      await submitReview({ productId: product.id, productName: product.name, name, email, rating, text }, trap);
      lastSent.current = Date.now();
      setThanks(true);
      setName('');
      setEmail('');
      setText('');
      setRating(5);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Review nahi gaya. Dobara try karo.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <section id="reviews" aria-labelledby="reviews-heading" className="mt-10 pt-8 border-t border-outline scroll-mt-24">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-10 items-start">
        {/* Summary */}
        <div className="flex flex-col gap-5 min-w-0">
          <div className="flex flex-col gap-1">
            <span className="font-label text-label-lg text-secondary">Dil se reviews</span>
            <h2 id="reviews-heading" className="font-headline text-headline-lg text-primary text-balance">
              Pyaare customers kya kehte hain
            </h2>
          </div>

          <div className="rounded-xl border border-outline bg-surface-container-low p-5 sm:p-6 flex flex-col gap-5">
            {count > 0 ? (
              <>
                <div className="flex items-center gap-4">
                  <span className="font-headline text-display-lg text-primary tabular-nums">{average.toFixed(1)}</span>
                  <div className="flex flex-col gap-1">
                    <Stars value={average} size="text-title-lg" />
                    <span className="font-body text-body-sm text-on-surface-muted">
                      Based on {count} {count === 1 ? 'review' : 'reviews'}
                    </span>
                  </div>
                </div>
                <ul className="flex flex-col gap-2 border-t border-outline pt-4">
                  {[5, 4, 3, 2, 1].map((stars, i) => (
                    <li key={stars} className="flex items-center gap-3 font-body text-body-sm text-on-surface-muted">
                      <span className="w-7 shrink-0 tabular-nums">{stars} ★</span>
                      <span className="h-2 flex-1 overflow-hidden rounded-full bg-surface-container" aria-hidden="true">
                        <span className="block h-full rounded-full bg-primary" style={{ width: `${(counts[i] / count) * 100}%` }} />
                      </span>
                      <span className="w-6 shrink-0 text-right tabular-nums">{counts[i]}</span>
                    </li>
                  ))}
                </ul>
              </>
            ) : (
              <div className="flex flex-col gap-1 py-2">
                <span className="font-title text-title-md text-primary">Abhi tak koi review nahi</span>
                <p className="font-body text-body-md text-on-surface-muted">Is gift ka pehla review aap likho. Baaki log aapka experience padhna pasand karenge.</p>
              </div>
            )}
          </div>
        </div>

        {/* Review form */}
        <form onSubmit={submit} noValidate className="relative min-w-0 rounded-xl border border-antique-gold bg-warm-beige text-on-warm-beige p-5 sm:p-7 flex flex-col gap-4">
          <div className="flex flex-col gap-1">
            <h3 className="font-headline text-headline-md text-primary">Apna review share karein</h3>
            <p className="font-body text-body-sm">Gift pasand aaya? Apna experience likho taaki baaki log bhi dekh sakein.</p>
          </div>

          {thanks ? (
            <div role="status" className="flex flex-col items-start gap-3 rounded-md bg-surface p-5">
              <Icon name="favorite" filled className="text-headline-md text-secondary" />
              <p className="font-accent text-accent-note text-primary">Shukriya! Aapka review mil gaya.</p>
              <p className="font-body text-body-sm text-on-surface-muted">Check hone ke baad ye is page par dikhega. Hum aapke email par bhi baat kar sakte hain.</p>
              <button type="button" onClick={() => setThanks(false)} className="font-label text-label-lg text-primary underline cursor-pointer">
                Ek aur review likhein
              </button>
            </div>
          ) : (
            <>
              <fieldset className="flex flex-col gap-2">
                <legend className="font-label text-label-lg mb-2">Rating chuno:</legend>
                <div className="flex items-center gap-2" role="radiogroup" aria-label="Rating">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      type="button"
                      role="radio"
                      aria-checked={rating === n}
                      aria-label={`${n} star${n > 1 ? 's' : ''}`}
                      onClick={() => setRating(n)}
                      className={`w-11 h-11 rounded-full flex items-center justify-center bg-surface border cursor-pointer transition-colors ${n <= rating ? 'border-antique-gold' : 'border-outline'}`}
                    >
                      <Icon name="star" filled={n <= rating} className={`text-title-lg ${n <= rating ? GOLD : 'text-outline-strong'}`} />
                    </button>
                  ))}
                </div>
              </fieldset>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="flex flex-col gap-1.5 min-w-0 font-label text-label-lg">
                  Aapka Naam *
                  <input value={name} maxLength={REVIEW_LIMITS.name} onChange={(e) => setName(e.target.value)} autoComplete="name" placeholder="e.g. Ananya Verma" className={field} />
                </label>
                <label className="flex flex-col gap-1.5 min-w-0 font-label text-label-lg">
                  Email *
                  <input type="email" value={email} maxLength={120} onChange={(e) => setEmail(e.target.value)} autoComplete="email" placeholder="e.g. ananya@email.com" className={field} />
                </label>
              </div>

              <label className="flex flex-col gap-1.5 font-label text-label-lg">
                Aapka Review *
                <textarea value={text} maxLength={REVIEW_LIMITS.text} rows={4} onChange={(e) => setText(e.target.value)} placeholder="Gift kaisa laga? Quality, packaging, sab batao..." className={`${field} rounded-xl resize-y`} />
              </label>
              <p className="-mt-2 font-body text-body-sm text-on-warm-beige/80">Aapka email sirf humein dikhega, review ke saath public nahi hoga.</p>

              {/* Honeypot, hidden from people */}
              <div className="absolute -left-[9999px] h-0 w-0 overflow-hidden" aria-hidden="true">
                <label>
                  Website
                  <input tabIndex={-1} autoComplete="off" value={trap} onChange={(e) => setTrap(e.target.value)} />
                </label>
              </div>

              {error && (
                <p role="alert" className="rounded-md bg-surface px-4 py-2 font-body text-body-sm font-semibold text-error">
                  {error}
                </p>
              )}

              <button type="submit" disabled={busy} className="self-start inline-flex items-center justify-center gap-2 px-7 py-3 rounded-full bg-primary text-on-primary font-label text-label-lg hover:bg-on-primary-container transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-wait">
                <Icon name="rate_review" className="text-title-md" />
                {busy ? 'Bhej rahe hain...' : 'Post Review'}
              </button>
            </>
          )}
        </form>
      </div>

      {/* Review cards */}
      {reviews.length > 0 && (
        <ul className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {reviews.map((r) => (
            <li key={r.id} className="min-w-0 flex flex-col justify-between gap-4 rounded-xl border border-outline bg-surface p-5">
              <div className="flex flex-col gap-3">
                <div className="flex items-center justify-between gap-2">
                  <Stars value={r.rating} />
                  {r.verified && <span className="rounded-full bg-tertiary-container px-3 py-1 font-label text-label-sm text-on-tertiary-container">Verified</span>}
                </div>
                <p className="font-body text-body-md text-on-surface break-words whitespace-pre-line">&ldquo;{r.text}&rdquo;</p>
              </div>
              <footer className="flex items-center justify-between gap-3 border-t border-outline pt-3 font-body text-body-sm">
                <span className="min-w-0 truncate font-title text-label-lg text-primary">
                  {r.name}
                  {r.city && ` • ${r.city}`}
                </span>
                <span className="shrink-0 text-on-surface-muted">{timeAgo(r.createdAtMs)}</span>
              </footer>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
