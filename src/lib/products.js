import { countsAsRevenue } from './stats.js';

// At or below this many units an item is low; at zero it is out.
export const LOW_STOCK = 10;

// Products with how much they sold, from the order list.
export function buildProducts(products, orders) {
  const sold = new Map();
  for (const o of orders) {
    if (!countsAsRevenue(o)) continue;
    for (const item of o.items) {
      const row = sold.get(item.name) ?? { units: 0, revenue: 0 };
      row.units += item.qty;
      row.revenue += item.qty * item.price;
      sold.set(item.name, row);
    }
  }
  return products.map((p) => ({ ...p, unitsSold: sold.get(p.name)?.units ?? 0, revenue: sold.get(p.name)?.revenue ?? 0 }));
}

export function stockStatus(stock, low = LOW_STOCK) {
  if (stock <= 0) return 'out';
  if (stock <= low) return 'low';
  return 'ok';
}

export function filterProducts(products, { query = '', status = 'all', low = LOW_STOCK } = {}) {
  const q = query.trim().toLowerCase();
  return products.filter((p) => {
    if (status !== 'all' && stockStatus(p.stock, low) !== status) return false;
    return !q || p.name.toLowerCase().includes(q) || p.id.toLowerCase().includes(q);
  });
}

const compare = {
  name: (a, b) => a.name.localeCompare(b.name),
  price: (a, b) => a.price - b.price,
  stock: (a, b) => a.stock - b.stock,
  unitsSold: (a, b) => a.unitsSold - b.unitsSold,
  revenue: (a, b) => a.revenue - b.revenue,
};

export function sortProducts(products, key = 'stock', dir = 'asc') {
  const cmp = compare[key] ?? compare.stock;
  const sign = dir === 'asc' ? 1 : -1;
  return [...products].sort((a, b) => sign * cmp(a, b) || a.id.localeCompare(b.id));
}

// Add units to one product. Anything that is not a positive whole number is ignored.
export function restock(products, id, units) {
  if (!Number.isInteger(units) || units <= 0) return products;
  if (!products.some((p) => p.id === id)) return products;
  return products.map((p) => (p.id === id ? { ...p, stock: p.stock + units } : p));
}

export function stockSummary(products, low = LOW_STOCK) {
  const counts = { ok: 0, low: 0, out: 0 };
  for (const p of products) counts[stockStatus(p.stock, low)] += 1;
  return { total: products.length, ...counts };
}
