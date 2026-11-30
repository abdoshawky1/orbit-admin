import test from 'node:test';
import assert from 'node:assert/strict';
import { LOW_STOCK, buildProducts, filterProducts, restock, sortProducts, stockStatus, stockSummary } from './products.js';

const products = [
  { id: 'P-01', name: 'Aero Headphones', price: 129, stock: 18 },
  { id: 'P-02', name: 'Nomad Backpack', price: 79, stock: 6 },
  { id: 'P-03', name: 'Pulse Band', price: 59, stock: 0 },
];
const orders = [
  { id: '#1', date: '2026-11-01', status: 'delivered', customer: { name: 'A', email: 'a@example.com' }, items: [{ name: 'Aero Headphones', price: 129, qty: 2 }], total: 258 },
  { id: '#2', date: '2026-11-02', status: 'paid', customer: { name: 'B', email: 'b@example.com' }, items: [{ name: 'Aero Headphones', price: 129, qty: 1 }, { name: 'Nomad Backpack', price: 79, qty: 1 }], total: 208 },
  { id: '#3', date: '2026-11-03', status: 'cancelled', customer: { name: 'C', email: 'c@example.com' }, items: [{ name: 'Aero Headphones', price: 129, qty: 5 }], total: 645 },
];

test('units and revenue come from paid orders only', () => {
  const rows = buildProducts(products, orders);
  const aero = rows.find((p) => p.id === 'P-01');
  assert.equal(aero.unitsSold, 3);
  assert.equal(aero.revenue, 387);
  assert.equal(rows.find((p) => p.id === 'P-02').unitsSold, 1);
  assert.equal(rows.find((p) => p.id === 'P-03').unitsSold, 0);
});

test('buildProducts keeps the input products untouched', () => {
  const copy = JSON.parse(JSON.stringify(products));
  buildProducts(products, orders);
  assert.deepEqual(products, copy);
});

test('stock status has three states with a boundary at the threshold', () => {
  assert.equal(stockStatus(0), 'out');
  assert.equal(stockStatus(-3), 'out');
  assert.equal(stockStatus(1), 'low');
  assert.equal(stockStatus(LOW_STOCK), 'low');
  assert.equal(stockStatus(LOW_STOCK + 1), 'ok');
});

test('filter by stock status and by name or id', () => {
  assert.deepEqual(filterProducts(products, { status: 'out' }).map((p) => p.id), ['P-03']);
  assert.deepEqual(filterProducts(products, { status: 'low' }).map((p) => p.id), ['P-02']);
  assert.deepEqual(filterProducts(products, { query: 'backpack' }).map((p) => p.id), ['P-02']);
  assert.deepEqual(filterProducts(products, { query: 'p-01' }).map((p) => p.id), ['P-01']);
  assert.equal(filterProducts(products, { query: 'nothing' }).length, 0);
});

test('sorting by stock puts the emptiest first by default', () => {
  assert.deepEqual(sortProducts(products).map((p) => p.id), ['P-03', 'P-02', 'P-01']);
  assert.deepEqual(sortProducts(products, 'stock', 'desc').map((p) => p.id), ['P-01', 'P-02', 'P-03']);
  assert.deepEqual(sortProducts(products, 'name', 'asc').map((p) => p.name), ['Aero Headphones', 'Nomad Backpack', 'Pulse Band']);
});

test('restock adds units and refuses anything that is not a positive whole number', () => {
  const after = restock(products, 'P-03', 20);
  assert.equal(after.find((p) => p.id === 'P-03').stock, 20);
  assert.equal(products.find((p) => p.id === 'P-03').stock, 0);
  assert.equal(restock(products, 'P-03', 0), products);
  assert.equal(restock(products, 'P-03', -5), products);
  assert.equal(restock(products, 'P-03', 2.5), products);
  assert.equal(restock(products, 'nope', 5), products);
});

test('summary counts the three states', () => {
  assert.deepEqual(stockSummary(products), { total: 3, ok: 1, low: 1, out: 1 });
  assert.deepEqual(stockSummary([]), { total: 0, ok: 0, low: 0, out: 0 });
});
