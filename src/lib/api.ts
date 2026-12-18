export async function api<T>(path: string, body?: unknown): Promise<T> {
  const res = await fetch(path, body ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : undefined).catch(() => null);
  const json = await res?.json().catch(() => null);
  if (!res?.ok || !json?.ok) throw new Error(json?.error ?? 'Network problem lag raha hai. Dobara try karo.');
  return json as T;
}
