import { MARQUEE_PHRASES, STUDIO_IMAGES } from '../data/studioData';
import { StudioImage } from './StudioImage';
import { Icon } from './Icon';

interface HeroProps {
  onExploreGifts: () => void;
  onOpenCustomModal: () => void;
}

export function Hero({ onExploreGifts, onOpenCustomModal }: HeroProps) {
  return (
    <>
      <section id="home" className="relative bg-surface pt-8 pb-12 overflow-hidden">
        <div className="max-w-[1280px] mx-auto px-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center animate-hero-settle">
            {/* Left Editorial Copy + Signature Emblem */}
            <div className="lg:col-span-6 flex flex-col items-start gap-6">
              <div className="flex flex-col sm:flex-row sm:items-center items-start gap-4 sm:gap-6">
                <div className="relative w-36 h-36 sm:w-40 sm:h-40 flex items-center justify-center shrink-0">
                  <svg viewBox="0 0 220 220" className="w-full h-full animate-spin-slow" aria-hidden="true">
                    <defs>
                      <path
                        id="heroCirclePath"
                        d="M 110, 110 m -85, 0 a 85,85 0 1,1 170,0 a 85,85 0 1,1 -170,0"
                      />
                    </defs>
                    <text
                      fill="#91433D"
                      fontFamily="Outfit, sans-serif"
                      fontSize="13"
                      fontWeight="600"
                      letterSpacing="0"
                    >
                      <textPath href="#heroCirclePath" startOffset="0%" textLength="532" lengthAdjust="spacing">
                        resin art • candles • 3D printed goodies • pipe cleaner phool • bilkul hatke •
                      </textPath>
                    </text>
                  </svg>
                  <StudioImage
                    src={STUDIO_IMAGES.logoEmblem}
                    alt="Bivaay Studio Crest"
                    className="absolute w-[100px] h-[100px] sm:w-28 sm:h-28 rounded-full object-cover"
                  />
                </div>
                <div className="flex flex-col gap-2 min-w-0">
                  <span className="font-accent text-[2rem] sm:text-[2.5rem] lg:text-[2.75rem] leading-[1.1] text-secondary text-balance">
                    Haath se bana. Dil se diya.
                  </span>
                  <span aria-hidden="true" className="block h-0.5 w-14 rounded-full bg-antique-gold" />
                  <span className="font-label text-[0.9375rem] sm:text-base font-semibold text-primary uppercase tracking-[0.16em] leading-snug">
                    Independent Indian Craft Studio
                  </span>
                </div>
              </div>

              <h1 className="font-headline text-display-xl text-primary text-balance">
                Gift dena hai. Boring nahi lagna hai.
              </h1>

              <p className="font-body text-body-lg text-on-surface-muted max-w-prose text-pretty">
                Resin se lekar candles tak, bouquets se 3D printed goodies tak. Har cheez thodi hatke,
                thodi handmade, aur bahut saari pyaar wali.
              </p>

              {/* Hero CTAs */}
              <div className="flex flex-wrap items-center gap-4 pt-1">
                <button
                  type="button"
                  onClick={onExploreGifts}
                  className="inline-flex items-center justify-center gap-2 px-8 py-4 rounded-full bg-primary text-on-primary font-label text-label-lg hover:bg-on-primary-container transition-colors duration-state-change ease-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 whitespace-nowrap cursor-pointer"
                >
                  <span>Chalo, gifts dekhte hain</span>
                  <Icon name="arrow_forward" className="text-title-md" />
                </button>

                <button
                  type="button"
                  onClick={onOpenCustomModal}
                  className="inline-flex items-center justify-center gap-2 px-8 py-4 rounded-full bg-surface text-primary border border-primary font-label text-label-lg hover:bg-primary-container transition-colors duration-state-change ease-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 whitespace-nowrap cursor-pointer"
                >
                  <span>Custom kuch banwana hai?</span>
                </button>
              </div>
            </div>

            {/* Right Editorial Product Composition */}
            <div className="lg:col-span-6 relative">
              <div className="relative rounded-xl overflow-hidden border border-outline bg-surface-container-low">
                <StudioImage
                  src={STUDIO_IMAGES.heroEditorialGifts}
                  alt="Handmade resin art, mogra candle, pipe cleaner bouquet, and 3D printed dino by Bivaay Studio"
                  className="w-full aspect-[4/3] object-cover"
                />
              </div>
              <div className="mt-4 lg:mt-0 lg:absolute lg:-bottom-5 lg:-left-6 bg-warm-beige text-on-warm-beige px-6 py-4 rounded-md border border-antique-gold max-w-xs shadow-sm">
                <p className="font-accent text-accent-note">Cute cheezein, serious pyaar.</p>
                <p className="font-body text-body-sm">100% studio-made in small batches</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Scrolling Marquee */}
      <section
        aria-label="Brand philosophy marquee"
        className="border-y border-outline bg-surface-container-low py-4 overflow-hidden"
      >
        <div className="animate-marquee items-center">
          {[0, 1].map((dupIndex) => (
            <div
              key={dupIndex}
              aria-hidden={dupIndex === 1}
              className="flex items-center gap-8 px-6 shrink-0"
            >
              {MARQUEE_PHRASES.map((item) => (
                <div key={`${dupIndex}-${item.text}`} className="flex items-center gap-8 shrink-0">
                  <span className={`font-title text-title-md tracking-wide uppercase ${item.colorClass}`}>
                    {item.text}
                  </span>
                  <span className="text-antique-gold text-title-md" aria-hidden="true">
                    ✦
                  </span>
                </div>
              ))}
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
