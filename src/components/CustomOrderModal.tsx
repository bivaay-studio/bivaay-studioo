import { useState } from 'react';
import type { CustomOrderBrief } from '../types';
import { useCatalog } from '../lib/live';
import { useWhatsApp } from '../lib/whatsapp';
import { Icon } from './Icon';

interface CustomOrderModalProps {
  isOpen: boolean;
  onClose: () => void;
}

/** Always offered, on top of the admin's categories. */
const OTHER_CRAFT = 'Kuch aur (bulk / return gifts / alag idea)';

const BUDGET_RANGES = ['₹500 – ₹1,000', '₹1,000 – ₹2,500', '₹2,500 – ₹5,000', 'Bulk (₹5,000+)'];

export function CustomOrderModal({ isOpen, onClose }: CustomOrderModalProps) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [pickedCraft, setPickedCraft] = useState('');
  const [budgetRange, setBudgetRange] = useState(BUDGET_RANGES[1]);
  const [idea, setIdea] = useState('');
  const [submittedBrief, setSubmittedBrief] = useState<CustomOrderBrief | null>(null);
  const whatsapp = useWhatsApp();
  const { categories } = useCatalog();

  if (!isOpen) return null;

  // What can be made comes from the admin's categories, so a new category shows up here by itself.
  const craftTypes = [...categories.map((c) => c.name), OTHER_CRAFT];
  const craftType = craftTypes.includes(pickedCraft) ? pickedCraft : craftTypes[0];

  const handleClose = () => {
    setSubmittedBrief(null);
    onClose();
  };

  const buildQuoteMessage = (brief: CustomOrderBrief) =>
    [
      `Hi Bivaay Studio! Custom Request ${brief.id}`,
      ...(brief.name ? [`Name: ${brief.name}`] : []),
      ...(brief.phone ? [`Phone: ${brief.phone}`] : []),
      `Craft: ${brief.craftType}`,
      `Budget: ${brief.budgetRange}`,
      ...(brief.idea ? [`Idea: ${brief.idea}`] : []),
    ].join('\n');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!whatsapp.enabled) return;

    const brief: CustomOrderBrief = {
      id: `REQ-${Math.floor(100 + Math.random() * 900)}`,
      name: name.trim(),
      phone: phone.trim(),
      craftType,
      budgetRange,
      idea: idea.trim(),
      createdAt: new Date().toLocaleDateString('en-IN'),
    };
    const url = whatsapp.url(buildQuoteMessage(brief));
    const waWindow = window.open(url, '_blank');
    if (!waWindow) window.location.href = url;
    setSubmittedBrief(brief);
    setName('');
    setPhone('');
    setIdea('');
  };

  const whatsappUrl = submittedBrief ? whatsapp.url(buildQuoteMessage(submittedBrief)) : whatsapp.url();

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="custom-order-title"
    >
      <div
        className="fixed inset-0 bg-charcoal/50 backdrop-blur-[2px]"
        onClick={handleClose}
        aria-hidden="true"
      />
      <div className="relative z-10 w-full max-w-xl bg-surface rounded-xl border border-outline p-6 md:p-8 max-h-[90vh] overflow-y-auto">
        <div className="flex items-start justify-between gap-4 border-b border-outline pb-4 mb-4">
          <div>
            <span className="font-accent text-accent-note text-secondary">
              Custom chahiye? Bas bol do.
            </span>
            <h2 id="custom-order-title" className="font-headline text-headline-md text-primary">
              Aapka idea, hamara creation.
            </h2>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close custom order modal"
            className="w-9 h-9 rounded-full border border-outline flex items-center justify-center hover:border-primary text-on-surface cursor-pointer shrink-0"
          >
            <Icon name="close" className="text-title-md" />
          </button>
        </div>

        {submittedBrief ? (
          <div className="flex flex-col gap-6 py-2">
            <div className="p-6 rounded-md bg-warm-beige text-on-warm-beige border border-antique-gold flex flex-col gap-1">
              <span className="font-label text-label-sm uppercase tracking-wider text-secondary">
                Request #{submittedBrief.id} Received
              </span>
              <h3 className="font-headline text-headline-md text-primary">
                Idea mast hai{submittedBrief.name ? `, ${submittedBrief.name}` : ''}!
              </h3>
              <p className="font-body text-body-md">
                Humari studio team 24 ghante mein colors aur quote ke saath aapse WhatsApp pe baat
                karegi.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-4">
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full bg-primary text-on-primary font-label text-label-lg hover:bg-on-primary-container transition-colors"
              >
                <Icon name="chat" className="text-title-md" />
                <span>WhatsApp pe bhejo</span>
              </a>
              <button
                type="button"
                onClick={handleClose}
                className="px-6 py-3.5 rounded-full border border-outline text-on-surface font-label text-label-lg hover:border-primary cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            {!whatsapp.enabled && (
              <p role="alert" className="rounded-md border border-outline bg-surface-container-low p-3 font-body text-body-sm text-on-surface">
                Studio ka WhatsApp number abhi set nahi hai. Tab tak <a href="#/contact" className="text-primary underline">Contact page</a> se message bhej do.
              </p>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="flex flex-col gap-1">
                <label htmlFor="custom-name" className="font-label text-label-lg text-on-surface">
                  Aapka Naam
                </label>
                <input
                  id="custom-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Priya Sharma"
                  className="px-4 py-2 rounded-md border border-outline bg-surface font-body text-body-md focus:outline-none focus:border-primary"
                />
              </div>
              <div className="flex flex-col gap-1">
                <label htmlFor="custom-phone" className="font-label text-label-lg text-on-surface">
                  WhatsApp Number
                </label>
                <input
                  id="custom-phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="Aapka WhatsApp number"
                  className="px-4 py-2 rounded-md border border-outline bg-surface font-body text-body-md focus:outline-none focus:border-primary"
                />
              </div>
            </div>

            <div className="flex flex-col gap-1">
              <label htmlFor="custom-craft" className="font-label text-label-lg text-on-surface">
                Kya Banwana Hai?
              </label>
              <select
                id="custom-craft"
                value={craftType}
                onChange={(e) => setPickedCraft(e.target.value)}
                className="px-4 py-2 rounded-md border border-outline bg-surface font-body text-body-md focus:outline-none focus:border-primary"
              >
                {craftTypes.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-1.5">
              <span className="font-label text-label-lg text-on-surface">Approx Budget</span>
              <div className="flex flex-wrap gap-2">
                {BUDGET_RANGES.map((range) => (
                  <button
                    key={range}
                    type="button"
                    onClick={() => setBudgetRange(range)}
                    className={`px-4 py-1.5 rounded-full font-label text-label-sm border transition-colors cursor-pointer ${
                      budgetRange === range
                        ? 'bg-secondary text-on-secondary border-secondary'
                        : 'bg-surface text-on-surface border-outline hover:border-secondary'
                    }`}
                  >
                    {range}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-col gap-1">
              <label htmlFor="custom-idea" className="font-label text-label-lg text-on-surface">
                Apna Idea Batao
              </label>
              <textarea
                id="custom-idea"
                rows={3}
                value={idea}
                onChange={(e) => setIdea(e.target.value)}
                placeholder="Colours, naam, occasion, ya koi inside joke jo add karwana ho..."
                className="px-4 py-2 rounded-md border border-outline bg-surface font-body text-body-md focus:outline-none focus:border-primary"
              />
            </div>

            <button
              type="submit"
              disabled={!whatsapp.enabled}
              className="mt-1 w-full py-3.5 rounded-full bg-primary text-on-primary font-label text-label-lg hover:bg-on-primary-container transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Studio ko Idea Bhejo
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
