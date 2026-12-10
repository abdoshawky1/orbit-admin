// Saved views: a page path plus its query string, with a readable name.
// Pure functions, so the naming and the de-duplication are testable without a browser.

const PAGES = { '/': 'Overview', '/orders': 'Orders', '/products': 'Products', '/customers': 'Customers' };
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

// '2026-11-01' -> '1 Nov'. Built from the parts so the device locale cannot change it.
function shortDate(iso) {
  const [y, m, d] = String(iso).split('-').map(Number);
  if (!y || !m || !d) return String(iso);
  return `${d} ${MONTHS[m - 1]}`;
}

const capitalise = (s) => s.charAt(0).toUpperCase() + s.slice(1);

/** A short name a person can read in a chip, e.g. "Orders: Paid, "omar"". */
export function describeView({ path, params }) {
  const search = new URLSearchParams(params ?? '');
  const page = PAGES[path] ?? 'View';
  const parts = [];

  const status = search.get('status');
  if (status && status !== 'all') parts.push(capitalise(status));
  const q = search.get('q')?.trim();
  if (q) parts.push(`"${q}"`);
  const days = search.get('days');
  if (days) parts.push(`Last ${days} days`);
  const from = search.get('from');
  const to = search.get('to');
  if (from && to) parts.push(`${shortDate(from)} to ${shortDate(to)}`);

  return parts.length ? `${page}: ${parts.join(', ')}` : page;
}

export const viewKey = (v) => `${v.path}?${v.params ?? ''}`;

/** Add a view, replacing an identical one so the list cannot fill with duplicates. */
export function addView(views, view, id) {
  const without = views.filter((v) => viewKey(v) !== viewKey(view));
  return [...without, { ...view, id, name: describeView(view) }];
}

export const removeView = (views, id) => views.filter((v) => v.id !== id);

/** Whatever was in storage is untrusted: drop junk, duplicates, and rename if needed. */
export function normalizeViews(raw) {
  if (!Array.isArray(raw)) return [];
  const seen = new Set();
  return raw
    .filter((v) => v && typeof v.path === 'string' && typeof v.params === 'string' && typeof v.id === 'string')
    .filter((v) => {
      const key = viewKey(v);
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .map((v) => ({ ...v, name: typeof v.name === 'string' && v.name.trim() ? v.name : describeView(v) }));
}
