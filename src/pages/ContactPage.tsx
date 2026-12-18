import { useState, type FormEvent } from 'react';
import { Field, fieldClass, Icon, Loader, primaryButton } from '../components/ui';
import { api } from '../lib/api';
import { useSettings } from '../lib/live';
import { useWhatsApp } from '../lib/whatsapp';

const TOPICS = ['Custom Gift Banwana Hai', 'Bulk / Return Gifts', 'Order ke baare mein', 'Bas "hi" bolna hai'];

export function ContactPage() {
  const [status, setStatus] = useState<'idle' | 'busy' | 'sent'>('idle');
  const [error, setError] = useState('');
  const whatsapp = useWhatsApp();
  const { email } = useSettings();

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    setStatus('busy');
    setError('');
    try {
      await api('/api/contact', Object.fromEntries(new FormData(form)));
      form.reset();
      setStatus('sent');
    } catch (err) {
      setError((err as Error).message);
      setStatus('idle');
    }
  };

  // Number and email come only from Admin > Settings.
  const channels = [
    ...(whatsapp.enabled ? [{ icon: 'chat', title: 'WhatsApp Studio Desk', text: whatsapp.display, href: whatsapp.url() }] : []),
    ...(email ? [{ icon: 'mail', title: 'Email Bhejo', text: email, href: `mailto:${email}` }] : []),
  ];

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-8 sm:py-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      {status === 'busy' && <Loader overlay label="Message bhej rahe hain..." />}
      <div className="lg:col-span-5 min-w-0 flex flex-col gap-4">
        <p className="font-accent text-accent-note text-secondary">Custom chahiye? Bas bol do.</p>
        <h1 className="font-headline text-display-lg text-primary text-balance">Baat karni hai? Ya koi ajeeb idea hai?</h1>
        <p className="font-body text-body-lg text-on-surface-muted">
          Birthday surprise ho, shaadi ke return gifts hon, ya bas "hi" bolna ho — hum sunne ke liye ready hain.
        </p>
        {channels.map((c) => (
          <a key={c.title} href={c.href} target="_blank" rel="noopener noreferrer" className="flex items-center gap-4 p-4 rounded-md border border-outline hover:border-primary">
            <Icon name={c.icon} className="text-headline-md text-primary shrink-0" />
            <span className="min-w-0">
              <span className="block font-title text-title-md">{c.title}</span>
              <span className="block font-body text-body-sm text-on-surface-muted break-words">{c.text}</span>
            </span>
          </a>
        ))}
        {whatsapp.enabled && (
          <div className="rounded-xl bg-secondary text-on-secondary p-6 flex flex-col items-start gap-3">
            <h2 className="font-headline text-headline-md">Shaadi, birthday, ya office party?</h2>
            <p className="font-body text-body-md">Bulk mein gifts chahiye? Tension mat lo, hum cover kar lenge.</p>
            <a href={whatsapp.url('Hi Bivaay Studio! Mujhe bulk gifts ka quote chahiye.')} target="_blank" rel="noopener noreferrer" className="px-5 py-2.5 rounded-full bg-surface text-secondary font-label text-label-lg hover:bg-warm-beige">
              WhatsApp pe quote lo
            </a>
          </div>
        )}
      </div>

      <form onSubmit={submit} className="lg:col-span-7 min-w-0 rounded-xl border border-outline bg-surface-container-low p-4 sm:p-8 flex flex-col gap-4">
        <h2 className="font-headline text-headline-md text-primary">Apna Idea Yahan Likho</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Aapka Naam" id="name" required maxLength={100} placeholder="Jaise: Priya Verma" />
          <Field label="Email ya WhatsApp" id="reach" required maxLength={120} placeholder="Email ya WhatsApp number" />
        </div>
        <label className="flex flex-col gap-1 font-label text-label-lg">
          Kis baare mein baat karni hai?
          <select name="topic" className={fieldClass}>
            {TOPICS.map((t) => <option key={t}>{t}</option>)}
          </select>
        </label>
        <label className="flex flex-col gap-1 font-label text-label-lg">
          Aapka Idea ya Message
          <textarea name="message" rows={4} required maxLength={1500} placeholder="Batao kya banwana hai, kitne pieces chahiye, aur kab tak..." className={fieldClass} />
        </label>
        <button type="submit" disabled={status === 'busy'} className={`${primaryButton} self-stretch sm:self-start`}>
          {status === 'busy' ? 'Bhej rahe hain...' : 'Message bhejo'}
        </button>
        {status === 'sent' && <p role="status" className="font-accent text-accent-note text-primary">Message mil gaya! Hum jaldi reply karenge.</p>}
        {error && <p role="alert" className="font-body text-body-sm text-error">{error}</p>}
      </form>
    </div>
  );
}
