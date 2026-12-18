import { useWhatsApp } from '../lib/whatsapp';
import { BULK_CTA, PRINCIPLES, STUDIO_IMAGES } from '../data/studioData';
import { StudioImage } from './StudioImage';
import { Icon } from './Icon';

interface AboutAndCustomSectionProps {
  onShopBulk: () => void;
}

export function AboutAndCustomSection({ onShopBulk }: AboutAndCustomSectionProps) {
  const whatsapp = useWhatsApp();
  return (
    <>
      {/* F. A Little About Our Creativity */}
      <section id="about-us" className="py-18 bg-surface border-t border-outline">
        <div className="max-w-[1280px] mx-auto px-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-6 relative">
              <div className="rounded-xl overflow-hidden border border-outline bg-surface-container-low">
                <StudioImage
                  src={STUDIO_IMAGES.studioCraftProcess}
                  alt="Artisan pouring teal and gold resin in the Bivaay Studio workshop"
                  className="w-full aspect-[4/3] object-cover"
                />
              </div>
            </div>

            <div className="lg:col-span-6 flex flex-col gap-6">
              <span className="font-accent text-accent-note text-on-tertiary-container">
                Aapka mood, hamara masterpiece.
              </span>
              <h2 className="font-headline text-display-lg text-primary text-balance">
                Machine se nahi, dil se banta hai.
              </h2>
              <p className="font-body text-body-lg text-on-surface-muted text-pretty">
                Har product ke peeche thoda creativity, thoda patience aur bahut saara pyaar hota hai.
                Kuch cheezein haath se banti hain, kuch 3D printer se. Lekin idea? Woh hamesha dil se
                aata hai.
              </p>

              <div className="grid grid-cols-2 gap-4 pt-2">
                <div className="bg-warm-beige text-on-warm-beige rounded-md p-4 flex flex-col gap-1">
                  <span className="font-headline text-headline-md text-primary tabular-nums">100%</span>
                  <span className="font-body text-body-sm">Small-batch studio crafted</span>
                </div>
                <div className="bg-surface-container-low border border-outline rounded-md p-4 flex flex-col gap-1">
                  <span className="font-headline text-headline-md text-secondary tabular-nums">0%</span>
                  <span className="font-body text-body-sm">Boring factory templates</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* G. Bulk & Live Stall Section */}
      <section id="custom-orders" className="py-14 bg-surface">
        <div className="max-w-[1280px] mx-auto px-6 flex flex-col items-center text-center gap-2">
          <p className="font-headline text-headline-md md:text-headline-lg text-on-surface text-balance">
            {BULK_CTA.lead}{' '}
            <mark className="inline-block bg-secondary text-on-secondary px-3 py-0.5 rounded-md">
              {BULK_CTA.leadHighlight}
            </mark>
          </p>
          <p className="font-headline text-headline-lg md:text-display-lg text-on-surface text-balance mt-2">
            {BULK_CTA.second}
          </p>
          <div className="relative pb-2">
            <span className="font-headline text-headline-lg md:text-display-lg text-primary">
              {BULK_CTA.secondHighlight}
            </span>
            <svg
              viewBox="0 0 400 12"
              preserveAspectRatio="none"
              className="absolute left-0 bottom-0 w-full h-2 text-secondary"
              aria-hidden="true"
            >
              <path d="M3 8 C 70 3, 140 10, 205 6 S 340 4, 397 7" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
            </svg>
          </div>
          <p className="font-label text-title-md text-secondary font-semibold mt-4">{BULK_CTA.reassure}</p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-4">
            {whatsapp.enabled && (
              <a
                href={whatsapp.url(BULK_CTA.quoteMessage)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center px-10 py-4 rounded-full border border-primary bg-surface text-primary font-label text-label-lg uppercase tracking-wide hover:bg-primary hover:text-on-primary transition-colors duration-state-change whitespace-nowrap"
              >
                Get a Quote
              </a>
            )}
            <button
              type="button"
              onClick={onShopBulk}
              className="inline-flex items-center justify-center px-10 py-4 rounded-full border border-primary bg-primary text-on-primary font-label text-label-lg uppercase tracking-wide hover:bg-on-primary-container transition-colors duration-state-change whitespace-nowrap cursor-pointer"
            >
              Shop Bulk Items
            </button>
          </div>
        </div>
      </section>

      {/* H. Why Choose Us? */}
      <section className="py-18 bg-surface">
        <div className="max-w-[1280px] mx-auto px-6 flex flex-col gap-8">
          <div className="text-center flex flex-col gap-1">
            <h2 className="font-headline text-headline-lg text-primary">
              Humare kuch chhote-mote principles.
            </h2>
            <p className="font-body text-body-md text-on-surface-muted">Boring gifts? Bilkul nahi.</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border-y border-outline divide-y sm:divide-y-0 sm:divide-x divide-outline">
            {PRINCIPLES.map((principle) => (
              <div
                key={principle.title}
                className="p-6 flex flex-col items-center text-center gap-2"
              >
                <Icon name={principle.icon} className={`text-[3.5rem] ${principle.iconColorClass}`} />
                <h3 className="font-title text-title-md text-on-surface">{principle.title}</h3>
                <p className="font-body text-body-sm text-on-surface-muted">
                  {principle.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
