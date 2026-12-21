// Gets a one-time Cloudflare Turnstile token. The widget shows only if Cloudflare needs a tap.
declare const __TURNSTILE_SITE_KEY__: string;

let loading: Promise<void> | undefined;
const load = () =>
  (loading ??= new Promise<void>((resolve, reject) => {
    const s = document.createElement('script');
    s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
    s.onload = () => resolve();
    s.onerror = () => { loading = undefined; s.remove(); reject(new Error('turnstile')); };
    document.head.appendChild(s);
  }));

export async function turnstileToken(): Promise<string> {
  if (!__TURNSTILE_SITE_KEY__) return '';
  await load();
  const turnstile = (window as any).turnstile;
  const box = document.createElement('div');
  box.style.cssText = 'position:fixed;bottom:16px;right:16px;z-index:9999';
  document.body.appendChild(box);
  let id: string | undefined;
  try {
    return await new Promise<string>((resolve) => {
      setTimeout(() => resolve(''), 60000);
      id = turnstile.render(box, {
        sitekey: __TURNSTILE_SITE_KEY__,
        appearance: 'interaction-only',
        callback: resolve,
        'error-callback': () => resolve(''),
      });
    });
  } finally {
    if (id) turnstile.remove(id);
    box.remove();
  }
}
