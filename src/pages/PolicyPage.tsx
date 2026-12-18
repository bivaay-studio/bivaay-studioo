import { POLICIES, POLICY_UPDATED, type PolicyPath } from '../data/policies';
import { Icon } from '../components/ui';
import { useSettings } from '../lib/live';
import { useWhatsApp } from '../lib/whatsapp';

/** Terms, Shipping and Privacy share this layout. The text lives in data/policies.ts. */
export function PolicyPage({ path, onOpenContact }: { path: PolicyPath; onOpenContact: () => void }) {
  const policy = POLICIES[path];
  const whatsapp = useWhatsApp();
  const { email } = useSettings();
  const link = 'inline-flex items-center gap-1.5 font-label text-label-lg text-primary hover:underline cursor-pointer';

  return (
    <article className="max-w-3xl mx-auto px-4 sm:px-6 py-8 sm:py-12 flex flex-col gap-8">
      <header className="flex flex-col gap-2">
        <h1 className="font-headline text-display-lg text-primary text-balance">{policy.title}</h1>
        <p className="font-body text-body-lg text-on-surface-muted">{policy.intro}</p>
        <p className="font-body text-body-sm text-on-surface-muted">Last updated: {POLICY_UPDATED}</p>
      </header>

      {policy.sections.map((section) => (
        <section key={section.heading} className="flex flex-col gap-3">
          <h2 className="font-title text-title-lg text-primary">{section.heading}</h2>
          {section.body.map((block, i) =>
            Array.isArray(block) ? (
              <ul key={i} className="list-disc pl-6 flex flex-col gap-1.5 font-body text-body-md text-on-surface">
                {block.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            ) : (
              <p key={i} className="font-body text-body-md text-on-surface">{block}</p>
            ),
          )}
        </section>
      ))}

      <section className="rounded-xl border border-outline bg-surface-container-low p-6 flex flex-col gap-3">
        <h2 className="font-title text-title-lg text-primary">Questions? Baat karte hain.</h2>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
          {whatsapp.enabled && (
            <a href={whatsapp.url()} target="_blank" rel="noopener noreferrer" className={link}>
              <Icon name="chat" className="text-title-md" />
              WhatsApp {whatsapp.display}
            </a>
          )}
          {email && (
            <a href={`mailto:${email}`} className={link}>
              <Icon name="mail" className="text-title-md" />
              {email}
            </a>
          )}
          <button type="button" onClick={onOpenContact} className={link}>
            <Icon name="edit_square" className="text-title-md" />
            Contact Us page
          </button>
        </div>
      </section>
    </article>
  );
}
