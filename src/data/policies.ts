import { rupees } from '../lib/format';

/** A string is a paragraph, a string[] is a bullet list. */
export interface PolicySection {
  heading: string;
  body: (string | string[])[];
}

export interface Policy {
  title: string;
  intro: string;
  sections: PolicySection[];
}

export type PolicyPath = '/shipping' | '/terms' | '/privacy';

export const POLICY_UPDATED = '15 December 2026';

export const POLICIES: Record<PolicyPath, Policy> = {
  '/shipping': {
    title: 'Shipping Policy',
    intro: 'How and when your Bivaay Studio order reaches you.',
    sections: [
      {
        heading: 'Where we ship',
        body: ['We currently deliver across India. Checkout accepts Indian mobile numbers and 6-digit PIN codes.'],
      },
      {
        heading: 'Shipping charges',
        body: [
          [
            'Shipping is priced per product, because every gift is different in size and weight. Each product shows its shipping charge in your cart.',
            'Optional gift wrap (Bivaay ribbon wrap and a handwritten card) is also priced per product and added only if you tick it.',
          ],
          'The exact amount is always shown in your cart and at checkout before you pay.',
        ],
      },
      {
        heading: 'Dispatch and delivery time',
        body: [
          [
            'Ready-to-ship gifts are dispatched in 3–4 days.',
            'Custom resin pieces and handmade bouquets take 7–10 days.',
          ],
          'After dispatch, delivery time depends on your location and the courier. If you need an update, message us with your order ID (it starts with BIV-).',
        ],
      },
      {
        heading: 'Damaged in transit',
        body: [
          'Please record an unboxing video when you open your parcel. If a piece is broken or damaged in transit, send us the video and we will send you a replacement.',
        ],
      },
      {
        heading: 'Address and contact details',
        body: [
          'Please double-check your address, PIN code and phone number at checkout. We cannot be responsible for delays caused by an incorrect or incomplete address.',
        ],
      },
    ],
  },

  '/terms': {
    title: 'Terms & Conditions',
    intro: 'The simple rules for using this website and ordering from Bivaay Studio.',
    sections: [
      {
        heading: 'About these terms',
        body: ['By using this website or placing an order with Bivaay Studio, you agree to these terms. If you do not agree, please do not use the site.'],
      },
      {
        heading: 'Handmade products',
        body: [
          'Our gifts are made by hand in small batches. Small differences in colour, size and finish are part of what makes each piece one of a kind, so your piece may look slightly different from the photos.',
        ],
      },
      {
        heading: 'Prices and payment',
        body: [
          'All prices are in Indian Rupees (₹). Prices and availability can change without notice.',
          'Where online payment is available, it is processed securely by Razorpay. If online payment is not available at checkout, we will contact you after you place your order to arrange payment.',
        ],
      },
      {
        heading: 'Orders',
        body: [
          'Placing an order is a request to buy. We may contact you to confirm details, and we may cancel an order if a product is unavailable or the details are incorrect. If you have already paid for a cancelled order, we will refund it.',
        ],
      },
      {
        heading: 'Custom orders',
        body: [
          'Custom pieces start with a WhatsApp conversation where we agree on the design, price and timeline. Custom items are made specially for you and cannot be returned.',
        ],
      },
      {
        heading: 'Damaged items, returns and exchanges',
        body: [
          'If a piece arrives damaged, send us an unboxing video and we will send a replacement (see our Shipping Policy). For any other return or exchange request, message us and we will look at it case by case.',
        ],
      },
      {
        heading: 'Our content',
        body: ['The photos, designs, text and logo on this website belong to Bivaay Studio. Please do not copy or reuse them without our written permission.'],
      },
      {
        heading: 'Liability',
        body: [
          'To the extent allowed by law, Bivaay Studio is not liable for indirect or consequential losses. Our liability for any order is limited to the amount you paid for it.',
        ],
      },
      {
        heading: 'Changes and governing law',
        body: ['We may update these terms from time to time. The latest version is always on this page. These terms are governed by the laws of India.'],
      },
    ],
  },

  '/privacy': {
    title: 'Privacy Policy',
    intro: 'What we collect, why we collect it, and who sees it.',
    sections: [
      {
        heading: 'What we collect',
        body: [
          [
            'Orders: your name, mobile number, email, delivery address, city, PIN code and an optional gift-card message.',
            'Contact form: your name, email or WhatsApp number, and your message.',
            'Custom orders: whatever you share with us on WhatsApp.',
          ],
        ],
      },
      {
        heading: 'How we use it',
        body: ['We use your details to process and deliver your order, reply to your questions, and contact you about your order or custom request. We do not sell your information.'],
      },
      {
        heading: 'Who else sees it',
        body: [
          [
            'Razorpay processes online payments. We never see or store your card or UPI details.',
            'Delivery partners receive your name, address and phone number so they can deliver your parcel.',
            'Order and enquiry details are emailed to the studio team so we can fulfil them.',
            'Our product catalogue is hosted on Google Firebase. It holds products and categories, not customer details.',
          ],
        ],
      },
      {
        heading: 'Cart, wishlist and storage',
        body: [
          'Your cart, wishlist, past order confirmations and checkout form are saved in your own browser so they are there when you come back. We do not use tracking cookies or advertising trackers. Razorpay’s payment window may use its own cookies while you pay.',
        ],
      },
      {
        heading: 'Your choices',
        body: [
          'You can ask us to correct or delete the details we hold about you by messaging us. You can clear your cart and wishlist at any time by clearing your browser data.',
        ],
      },
      {
        heading: 'Changes',
        body: ['If we change this policy, the latest version will always be on this page.'],
      },
    ],
  },
};
