import { test } from 'node:test';
import assert from 'node:assert/strict';
import { addView, describeView, normalizeViews, removeView, viewKey } from './views.js';

test('names a filtered order view the way a person would say it', () => {
  assert.equal(describeView({ path: '/orders', params: 'status=paid' }), 'Orders: Paid');
  assert.equal(describeView({ path: '/orders', params: 'status=paid&q=omar' }), 'Orders: Paid, "omar"');
  assert.equal(describeView({ path: '/orders', params: 'q=%20omar%20' }), 'Orders: "omar"');
});

test('names a range view, preset or custom', () => {
  assert.equal(describeView({ path: '/', params: 'days=7' }), 'Overview: Last 7 days');
  assert.equal(describeView({ path: '/', params: 'from=2026-11-01&to=2026-11-29' }), 'Overview: 1 Nov to 29 Nov');
});

test('a bare page has no suffix', () => {
  assert.equal(describeView({ path: '/orders', params: '' }), 'Orders');
  assert.equal(describeView({ path: '/orders', params: 'status=all' }), 'Orders');
  assert.equal(describeView({ path: '/somewhere-else', params: '' }), 'View');
});

test('saving the same view twice keeps one entry, the newest', () => {
  let views = addView([], { path: '/orders', params: 'status=paid' }, 'a');
  views = addView(views, { path: '/orders', params: 'status=paid' }, 'b');
  assert.equal(views.length, 1);
  assert.equal(views[0].id, 'b');
  assert.equal(views[0].name, 'Orders: Paid');
});

test('different views live side by side and can be removed', () => {
  let views = addView([], { path: '/orders', params: 'status=paid' }, 'a');
  views = addView(views, { path: '/', params: 'days=7' }, 'b');
  assert.equal(views.length, 2);
  views = removeView(views, 'a');
  assert.deepEqual(views.map((v) => v.id), ['b']);
  assert.equal(viewKey(views[0]), '/?days=7');
});

test('storage junk is dropped and duplicates collapse', () => {
  const raw = [
    { id: 'a', path: '/orders', params: 'status=paid', name: 'Paid orders' },
    { id: 'b', path: '/orders', params: 'status=paid', name: 'duplicate' },
    { id: 'c', path: 5, params: 'x' },
    null,
    { id: 'd', path: '/orders', params: 'q=omar' },
  ];
  const views = normalizeViews(raw);
  assert.deepEqual(views.map((v) => v.id), ['a', 'd']);
  assert.equal(views[1].name, 'Orders: "omar"'); // a missing name is rebuilt, not left blank
  assert.deepEqual(normalizeViews('nope'), []);
});
