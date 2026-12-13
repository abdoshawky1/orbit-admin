import { test } from 'node:test';
import assert from 'node:assert/strict';
import { applyBulkStatus, sharedNextStatuses } from './bulk.js';

const orders = [
  { id: '#1', status: 'pending', total: 10 },
  { id: '#2', status: 'pending', total: 20 },
  { id: '#3', status: 'paid', total: 30 },
  { id: '#4', status: 'delivered', total: 40 },
];

test('offers only the steps every selected order can take', () => {
  assert.deepEqual(sharedNextStatuses(orders, ['#1', '#2']), ['paid', 'cancelled']);
  assert.deepEqual(sharedNextStatuses(orders, ['#1', '#3']), ['cancelled']);
  assert.deepEqual(sharedNextStatuses(orders, ['#4']), []);
  assert.deepEqual(sharedNextStatuses(orders, []), []);
});

test('moves every eligible order and leaves the rest alone', () => {
  const { orders: next, changed, skipped } = applyBulkStatus(orders, ['#1', '#2', '#4'], 'paid');
  assert.deepEqual(changed, ['#1', '#2']);
  assert.deepEqual(skipped, [{ id: '#4', from: 'delivered' }]);
  assert.deepEqual(next.map((o) => o.status), ['paid', 'paid', 'paid', 'delivered']);
  assert.equal(next[3], orders[3]); // untouched rows keep their identity
});

test('a cancelled order cannot be moved twice', () => {
  const cancelled = orders.map((o) => (o.id === '#1' ? { ...o, status: 'cancelled' } : o));
  const { changed, skipped } = applyBulkStatus(cancelled, ['#1', '#2'], 'paid');
  assert.deepEqual(changed, ['#2']);
  assert.deepEqual(skipped, [{ id: '#1', from: 'cancelled' }]);
});

test('ids that are no longer in the list are reported, not dropped', () => {
  const { changed, skipped } = applyBulkStatus(orders, ['#2', '#999'], 'paid');
  assert.deepEqual(changed, ['#2']);
  assert.deepEqual(skipped, [{ id: '#999', from: null }]);
});

test('the input list is not mutated', () => {
  const copy = JSON.parse(JSON.stringify(orders));
  applyBulkStatus(orders, ['#1'], 'paid');
  assert.deepEqual(orders, copy);
});

test('bulk moves record the same history as single moves', () => {
  const meta = { at: '2026-12-13T09:00:00.000Z', by: 'admin@orbit.demo' };
  const { orders: next } = applyBulkStatus(orders, ['#1', '#4'], 'paid', meta);
  assert.deepEqual(next.find((o) => o.id === '#1').history, [{ from: 'pending', to: 'paid', at: meta.at, by: meta.by }]);
  assert.equal(next.find((o) => o.id === '#4').history, undefined); // skipped, so nothing recorded
});
