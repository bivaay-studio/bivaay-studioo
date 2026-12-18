import type { FaqItem, PrincipleItem } from '../types';

export const STUDIO_IMAGES = {
  logoEmblem:
    '/images/logo-mark.png',
  heroEditorialGifts:
    '/images/hero1.jpg',
  studioCraftProcess:
    '/images/machinimgmanisporuting.jpg',
};

export const BULK_CTA = {
  lead: 'Shaadi, birthday ya corporate event ke liye',
  leadHighlight: 'live stall lagwani hai?',
  second: 'Ya guests, clients aur employees k lie',
  secondHighlight: 'bulk mei gifts chahie?',
  reassure: 'Tension mat lo, hum cover kar lenge!',
  quoteMessage: 'Hi! Mujhe bulk gifts / live stall ke liye quote chahiye.',
};

export const MARQUEE_PHRASES = [
  { text: 'Haath se bana', colorClass: 'text-primary' },
  { text: 'Dil se diya', colorClass: 'text-secondary' },
  { text: 'No boring gifts allowed', colorClass: 'text-on-surface' },
  { text: 'Thoda hatke, thoda pyaara', colorClass: 'text-primary' },
  { text: 'Made with love, not machines', colorClass: 'text-secondary' },
];

/** Shown on every product page. Products and categories are fully admin-managed, so this is not per category. */
export const PRODUCT_INFO = {
  box: 'Aapka handmade piece, Bivaay Studio ka care card aur gift-ready packaging.',
  care: 'Soft, sookhe kapde se saaf karo. Tez dhoop, garmi aur paani se door rakho.',
  dispatch: 'Dispatches in 3–4 days',
};

export const PRINCIPLES: PrincipleItem[] = [
  {
    icon: 'volunteer_activism',
    iconColorClass: 'text-secondary',
    title: 'Handmade with love',
    description: 'Har piece mein personal touch.',
  },
  {
    icon: 'auto_awesome',
    iconColorClass: 'text-primary',
    title: 'One of a kind',
    description: 'Copy-paste creativity nahi.',
  },
  {
    icon: 'redeem',
    iconColorClass: 'text-antique-gold',
    title: 'Made for gifting',
    description: 'Khushi pack karke bhejte hain.',
  },
  {
    icon: 'brush',
    iconColorClass: 'text-muted-sage-green',
    title: 'Custom made',
    description: 'Aapka idea, hamara creation.',
  },
];

export const FAQS: FaqItem[] = [
  {
    id: 'faq-1',
    question: 'Custom products kaise order karein?',
    answer:
      'Bas "WhatsApp pe quote lo" button dabao aur apna ajeeb ya pyaara idea batao. Hum colors, naam aur preview confirm karke banana shuru karenge.',
  },
  {
    id: 'faq-2',
    question: 'Delivery mein kitna time lagega?',
    answer:
      'Ready-to-ship gifts 3-5 din mein pahunch jaate hain. Custom resin aur handmade bouquets ko 7-10 din lagte hain — achhi cheez mein thoda sabr lagta hai!',
  },
  {
    id: 'faq-3',
    question: 'Personalised products available hain?',
    answer:
      'Haan bilkul! Naam, date, favourite flowers, ya inside joke — jo likhwana ho, hum resin, candles aur gift tags pe add kar dete hain.',
  },
  {
    id: 'faq-4',
    question: 'Return ya exchange possible hai?',
    answer:
      'Agar transit mein koi piece toot jaaye, toh unboxing video bhejo — hum bina sawaal kiye naya bhejenge. Custom items return nahi hote, par pyaar poora milta hai.',
  },
  {
    id: 'faq-5',
    question: 'Bulk gifting available hai?',
    answer:
      'Shaadi ke return gifts, birthday favours ya office hampers — 15 se 500 pieces tak hum sab cover kar lenge special studio pricing ke saath.',
  },
  {
    id: 'faq-6',
    question: 'Products handmade hain ya machine-made?',
    answer:
      'Resin, candles, soaps aur bouquets 100% haath se bante hain. Sirf 3D-printed goodies humare studio 3D printer pe banti hain, aur finishing phir bhi haath se hoti hai!',
  },
];