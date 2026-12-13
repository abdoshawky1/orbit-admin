import { nextStatuses, recordChange } from './orders.js';

// The steps every selected order can take, so the toolbar never offers a move
// that would be silently ignored for half the selection.
export function sharedNextStatuses(orders, ids) {
  const chosen = orders.filter((o) => ids.includes(o.id));
  if (!chosen.length) return [];
  return chosen
    .map((o) => nextStatuses(o.status))
    .reduce((acc, list) => acc.filter((s) => list.includes(s)));
}

/**
 * Move many orders to the same status in one go.
 *
 * Pure, and honest about the parts it could not do: orders already past that
 * step are reported as skipped with the status they are in, and ids that are no
 * longer in the list are reported as missing rather than dropped quietly.
 *
 * @returns {{orders: Array, changed: string[], skipped: Array<{id: string, from: string|null}>}}
 */
export function applyBulkStatus(orders, ids, status, meta) {
  const wanted = new Set(ids);
  const changed = [];
  const skipped = [];

  const next = orders.map((o) => {
    if (!wanted.has(o.id)) return o;
    wanted.delete(o.id);
    if (!nextStatuses(o.status).includes(status)) {
      skipped.push({ id: o.id, from: o.status });
      return o;
    }
    changed.push(o.id);
    return recordChange(o, status, meta);
  });

  for (const id of wanted) skipped.push({ id, from: null }); // gone from the list

  return { orders: next, changed, skipped };
}
