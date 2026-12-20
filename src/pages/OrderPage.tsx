import { Icon, primaryButton, Totals } from '../components/ui';
import { rupees } from '../lib/format';
import { useWhatsApp } from '../lib/whatsapp';
import type { OrderConfirmation } from '../types';

const STATUS = {
  paid: ['task_alt', 'Payment ho gaya, order confirmed!', 'Hum banana shuru kar rahe hain.'],
  pending: ['task_alt', 'Order mil gaya!', 'Payment abhi baaki hai. Hum aapke number ya email pe contact karenge.'],
  verifying: ['hourglass_top', 'Payment confirm ho raha hai', 'Dobara pay mat karo. Hum check karke aapko batayenge.'],
} as const;

export function OrderPage({ order, onShop }: { order: OrderConfirmation; onShop: () => void }) {
  const [icon, title, message] = STATUS[order.paymentStatus ?? 'pending'];
  const whatsapp = useWhatsApp();
  return (
    <div className="max-w-xl mx-auto px-4 sm:px-6 py-8 flex flex-col gap-5">
      <div className="p-6 rounded-xl bg-warm-beige border border-antique-gold flex flex-col items-center text-center gap-2">
        <Icon name={icon} className="text-headline-lg text-primary" />
        <h1 className="font-headline text-headline-md text-primary">{title}</h1>
        <p className="font-body text-body-md">{order.customerName}, {message}</p>
      </div>
      <div className="rounded-md border border-outline bg-surface-container-low p-4 flex flex-col gap-3 font-body text-body-sm">
        <p className="break-all">
          Order <strong>{order.orderId}</strong> · {order.createdAt}
          {order.paymentId && <><br />Payment ID: {order.paymentId}</>}
        </p>
        <ul className="border-y border-outline py-3 flex flex-col gap-1">
          {order.items.map((item, i) => (
            <li key={i} className="flex justify-between gap-3">
              <span>{item.qty}× {item.name} ({item.variant})</span>
              <span className="tabular-nums">{rupees(item.price * item.qty)}</span>
            </li>
          ))}
        </ul>
        <Totals {...order} />
        <p>Delivery: {[order.address, order.area, order.city, order.state].filter(Boolean).join(', ')} - {order.pincode}</p>
        {order.paymentStatus !== 'verifying' && (
          <p className="text-on-surface-muted">
            Details email pe bhej di gayi hain: {order.email}. Email na dikhe to Spam ya Promotions folder dekho aur "Not spam" mark kar do.
          </p>
        )}
      </div>
      <button type="button" onClick={onShop} className={primaryButton}>Aur gifts dekhein</button>
      {whatsapp.enabled && (
        <a href={whatsapp.url(`Hi Bivaay Studio! Mera order ${order.orderId} hai, ek sawaal tha.`)} target="_blank" rel="noopener noreferrer" className="text-center font-label text-label-lg text-secondary hover:underline">
          Order ke baare mein sawaal?
        </a>
      )}
    </div>
  );
}
