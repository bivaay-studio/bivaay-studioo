const value = (v) =>
  'arrayValue' in v ? (v.arrayValue.values ?? []).map(value)
  : 'integerValue' in v ? Number(v.integerValue)
  : Object.values(v)[0];

// "Name = price" per line. No lines means a single option at the main price.
export function variantsOf(p) {
  const lines = String(p.options ?? '').split('\n').map((l) => l.split('=').map((s) => s.trim()));
  const valid = lines.filter(([n, v]) => n && !n.startsWith('__') && Number.isInteger(Number(v)) && Number(v) > 0);
  return Object.fromEntries(valid.length ? valid.map(([n, v], i) => [n, i === 0 ? p.price : Number(v)]) : [['Standard', p.price]]);
}

/** REST address of the products collection, or null when Firebase is not configured. */
export function productsBase(env) {
  const { VITE_FIREBASE_PROJECT_ID: project, VITE_FIREBASE_API_KEY: key, VITE_FIREBASE_DATABASE_ID: db } = env;
  if (!project || !key) return null;
  return { url: `https://firestore.googleapis.com/v1/projects/${project}/databases/${db || '(default)'}/documents/stores/main/products`, key };
}

/** null means the admin has not added any product yet. Throws if Firebase cannot be read. */
export async function fetchProducts(env, fields = []) {
  const base = productsBase(env);
  if (!base) return null;
  const { url: BASE, key } = base;
  const mask = fields.map((f) => `&mask.fieldPaths=${f}`).join('');
  // Firestore returns at most `pageSize` documents per request, so keep asking until there are no more pages.
  const documents = [];
  let pageToken = '';
  do {
    const res = await fetch(`${BASE}?key=${key}&pageSize=300${mask}${pageToken ? `&pageToken=${encodeURIComponent(pageToken)}` : ''}`);
    if (!res.ok) throw new Error(`Firestore ${res.status}`);
    const body = await res.json();
    documents.push(...(body.documents ?? []));
    pageToken = body.nextPageToken ?? '';
  } while (pageToken);
  if (!documents.length) return null;
  return documents.map((d) => ({
    id: d.name.split('/').pop(),
    ...Object.fromEntries(Object.entries(d.fields ?? {}).map(([k, v]) => [k, value(v)])),
  }));
}
