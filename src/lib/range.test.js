import test from 'node:test';
import assert from 'node:assert/strict';
import { MAX_DAYS, presetRange, validateRange } from './range.js';

const TODAY = '2026-11-29';

test('a preset covers the last N days, including today', () => {
  assert.deepEqual(presetRange(TODAY, 7), { from: '2026-11-23', to: TODAY, days: 7 });
  assert.deepEqual(presetRange(TODAY, 30), { from: '2026-10-31', to: TODAY, days: 30 });
  assert.deepEqual(presetRange(TODAY, 1), { from: TODAY, to: TODAY, days: 1 });
});

test('a valid custom range counts both ends', () => {
  assert.deepEqual(validateRange('2026-11-01', '2026-11-15', TODAY), { from: '2026-11-01', to: '2026-11-15', days: 15 });
  assert.deepEqual(validateRange(TODAY, TODAY, TODAY), { from: TODAY, to: TODAY, days: 1 });
});

test('reversed, future and empty ranges are rejected', () => {
  assert.equal(validateRange('2026-11-15', '2026-11-01', TODAY).error, 'The start date is after the end date.');
  assert.equal(validateRange('2026-11-01', '2026-11-30', TODAY).error, 'The end date is in the future.');
  assert.equal(validateRange('', '2026-11-01', TODAY).error, 'Pick a start and an end date.');
});

test('dates that do not exist are rejected', () => {
  assert.equal(validateRange('2026-02-31', '2026-03-02', TODAY).error, 'Pick a start and an end date.');
  assert.equal(validateRange('2026-13-01', '2026-13-02', TODAY).error, 'Pick a start and an end date.');
  // 2028 is a leap year, so 29 February is real.
  assert.equal(validateRange('2028-02-29', '2028-03-01', '2028-12-31').days, 2);
});

test('ranges longer than the cap are rejected', () => {
  assert.equal(validateRange('2025-01-01', '2026-11-29', TODAY).error, `Keep the range to ${MAX_DAYS} days or fewer.`);
  assert.equal(validateRange('2025-11-29', '2026-11-29', TODAY).days, MAX_DAYS);
});
