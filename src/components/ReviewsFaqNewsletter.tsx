import { useEffect, useMemo, useState } from 'react';
import { FAQS } from '../data/studioData';
import { timeAgo } from '../lib/format';
import { useAllReviews } from '../lib/live';
import { Icon } from './ui';

const SHOWN = 3;

const shuffled = <T,>(items: T[]) => {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

/** Real customer reviews from the admin's database. Reshuffled at random every 3 to 4 minutes. */
function HomeReviews() {
  const all = useAllReviews();
  const [round, setRound] = useState(0);

  useEffect(() => {
    if (all.length <= SHOWN) return;
    const timer = window.setTimeout(() => setRound((n) => n + 1), (180 + Math.random() * 60) * 1000);
    return () => window.clearTimeout(timer);
  }, [round, all.length]);

  const picked = useMemo(() => shuffled(all).slice(0, SHOWN), [all, round]);
  if (!picked.length) return null;

  return (
    <section className="py-18 bg-surface border-t border-outline">
      <div className="max-w-[1280px] mx-auto px-6 flex flex-col gap-8">
        <div className="text-center flex flex-col gap-1">
          <span className="font-accent text-accent-note text-secondary">Hum banayenge, aap surprise karna.</span>
          <h2 className="font-headline text-headline-lg text-primary">Hum nahi bolenge, aap sun lo.</h2>
        </div>
        <div key={round} className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch animate-fade-in">
          {picked.map((r) => (
            <article key={r.id} className="bg-surface border border-outline rounded-md p-6 flex flex-col justify-between gap-4 h-full min-w-0">
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1" role="img" aria-label={`${r.rating} out of 5 stars`}>
                    {[1, 2, 3, 4, 5].map((n) => (
                      <Icon key={n} name="star" filled={n <= r.rating} className="text-title-md text-antique-gold" />
                    ))}
                  </div>
                  {r.verified && <span className="rounded-full bg-tertiary-container px-3 py-1 font-label text-label-sm text-on-tertiary-container">Verified</span>}
                </div>
                <p className="font-body text-body-md text-on-surface break-words whitespace-pre-line">"{r.text}"</p>
              </div>
              <footer className="flex items-center justify-between gap-3 pt-2 border-t border-outline">
                <span className="min-w-0 truncate font-title text-title-md text-primary">{r.name}{r.city && ` • ${r.city}`}</span>
                <span className="shrink-0 font-body text-body-sm text-on-surface-muted">{timeAgo(r.createdAtMs)}</span>
              </footer>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

export function ReviewsFaqNewsletter() {
  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSubscribed(true);
    setEmail('');
  };

  return (
    <>
      {/* I. Customer Reviews (live from the database) */}
      <HomeReviews />

      {/* J. Frequently Asked Questions */}
      <section className="py-18 bg-surface border-t border-outline">
        <div className="max-w-[1280px] mx-auto px-6 flex flex-col gap-8">
          <div className="text-center flex flex-col gap-1">
            <h2 className="font-headline text-headline-lg text-primary">
              Aapke sawaal, humare jawaab.
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
            {FAQS.map((faq) => (
              <details
                key={faq.id}
                className="group border border-outline rounded-md bg-surface-container-low"
              >
                <summary className="flex items-center justify-between gap-4 p-4 cursor-pointer list-none">
                  <span className="font-title text-title-md text-on-surface">{faq.question}</span>
                  <Icon name="add" className="text-primary transition-transform duration-state-change group-open:rotate-45 shrink-0" />
                </summary>
                <div className="px-4 pb-4">
                  <p className="font-body text-body-md text-on-surface-muted">{faq.answer}</p>
                </div>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* K. Newsletter */}
      <section id="newsletter" className="py-18 bg-surface border-t border-outline">
        <div className="max-w-[1280px] mx-auto px-6">
          <div className="bg-warm-beige text-on-warm-beige rounded-xl p-8 md:p-12 flex flex-col lg:flex-row items-center justify-between gap-8">
            <div className="flex flex-col gap-2 max-w-lg">
              <h2 className="font-headline text-headline-lg text-primary text-balance">
                Inbox mein thoda creativity bhejein?
              </h2>
              <p className="font-body text-body-md text-on-warm-beige">
                Naye drops, cute products aur special offers. Spam nahi bhejenge, promise.
              </p>
            </div>
            <form
              onSubmit={handleSubmit}
              className="w-full lg:w-auto flex flex-col sm:flex-row items-stretch sm:items-center gap-2"
            >
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Aapka email address..."
                aria-label="Email address"
                className="min-w-0 sm:flex-1 lg:min-w-[260px] px-6 py-4 rounded-full bg-surface border border-outline font-body text-body-md text-on-surface focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
              />
              <button
                type="submit"
                className="px-8 py-4 rounded-full bg-primary text-on-primary font-label text-label-lg hover:bg-on-primary-container transition-colors duration-state-change shrink-0 whitespace-nowrap cursor-pointer"
              >
                Subscribe
              </button>
            </form>
          </div>
          {subscribed && (
            <p role="status" className="mt-4 text-center font-accent text-accent-note text-primary">
              Done! Ab aapka inbox bhi thoda hatke lagega.
            </p>
          )}
        </div>
      </section>
    </>
  );
}
