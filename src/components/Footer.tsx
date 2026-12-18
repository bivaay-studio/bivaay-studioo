import { STUDIO_IMAGES } from '../data/studioData';
import { useSettings } from '../lib/live';
import { useWhatsApp } from '../lib/whatsapp';
import { StudioImage } from './StudioImage';

interface FooterProps {
  onGoToSection: (id: string) => void;
  onOpenPage: (path: string) => void;
  onOpenShop: () => void;
  onOpenCustom: () => void;
}

export function Footer({ onGoToSection, onOpenPage, onOpenShop, onOpenCustom }: FooterProps) {
  const whatsapp = useWhatsApp();
  const { email } = useSettings();
  const link = 'text-left w-fit font-body text-body-sm text-primary-container hover:text-warm-beige cursor-pointer';
  const column = 'min-w-0 flex flex-col items-start gap-2';
  const heading = 'font-title text-title-md text-warm-beige';

  const explore = [
    ['Home', () => onGoToSection('home')],
    ['Shop All', onOpenShop],
    ['Our Story', () => onGoToSection('about-us')],
    ['Custom Orders', onOpenCustom],
  ] as const;
  const help = [
    ['Shipping Policy', '/shipping'],
    ['Terms & Conditions', '/terms'],
    ['Privacy Policy', '/privacy'],
    ['Contact Us', '/contact'],
  ] as const;
  const hasContact = whatsapp.enabled || Boolean(email);

  return (
    <footer className="bg-primary text-on-primary pt-12 lg:pt-18 pb-24 sm:pb-8">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 flex flex-col gap-10">
        <div className="grid grid-cols-2 lg:grid-cols-12 gap-x-4 gap-y-8 lg:gap-8">
          <div className="col-span-2 lg:col-span-5 flex flex-col gap-4">
            <div className="flex items-center gap-2">
              <StudioImage src={STUDIO_IMAGES.logoEmblem} alt="Bivaay Studio" className="w-12 h-12 rounded-full object-cover border border-warm-beige" />
              <span className="font-headline text-headline-md text-on-primary">Bivaay Studio</span>
            </div>
            <p className="font-body text-body-md text-primary-container max-w-sm">
              An independent Indian handmade gifting studio crafting thoughtful, one-of-a-kind gifts with a whole lot of dil.
            </p>
            <p className="font-accent text-accent-note text-warm-beige">Made by hands. Filled with emotions. Gifted with love.</p>
          </div>

          <nav aria-label="Explore" className={`${column} lg:col-span-2`}>
            <h3 className={heading}>Explore</h3>
            {explore.map(([label, onClick]) => (
              <button key={label} type="button" onClick={onClick} className={link}>{label}</button>
            ))}
          </nav>

          <nav aria-label="Help and policies" className={`${column} lg:col-span-2`}>
            <h3 className={heading}>Help</h3>
            {help.map(([label, path]) => (
              <button key={path} type="button" onClick={() => onOpenPage(path)} className={link}>{label}</button>
            ))}
          </nav>

          {hasContact && (
            <div className={`${column} col-span-2 lg:col-span-3`}>
              <h3 className={heading}>Baat Karein?</h3>
              {email && <a href={`mailto:${email}`} className={`${link} break-all`}>{email}</a>}
              {whatsapp.enabled && (
                <a href={whatsapp.url()} target="_blank" rel="noopener noreferrer" className={link}>{whatsapp.display} (WhatsApp)</a>
              )}
            </div>
          )}
        </div>

        <div className="pt-6 border-t border-muted-sage-green flex flex-col sm:flex-row items-center justify-between gap-2">
          <p className="font-body text-body-sm text-primary-container">© {new Date().getFullYear()} Bivaay Studio. All rights reserved.</p>
          <p className="font-body text-body-sm text-warm-beige">Haath se bana. Dil se diya.</p>
        </div>
      </div>
    </footer>
  );
}
