import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useOrders } from '../hooks/useOrders.jsx';
import { STATUSES, filterOrders, paginate, sortOrders } from '../lib/orders.js';
import { applyBulkStatus, sharedNextStatuses } from '../lib/bulk.js';
import { ordersToCSV } from '../lib/csv.js';
import { formatDate, formatMoneyExact } from '../lib/format.js';
import StatusBadge from '../components/StatusBadge.jsx';
import OrderDrawer from '../components/OrderDrawer.jsx';
import SavedViews from '../components/SavedViews.jsx';

const PAGE_SIZE = 12;
const COLUMNS = [
  ['id', 'Order'], ['date', 'Date'], ['customer', 'Customer'], ['total', 'Total'], ['status', 'Status'],
];

export default function Orders() {
  const { orders, setStatus, setStatusMany } = useOrders();
  // Filters live in the URL, so a filtered view can be shared or refreshed.
  const [params, setParams] = useSearchParams();
  const query = params.get('q') ?? '';
  const status = STATUSES.includes(params.get('status')) ? params.get('status') : 'all';
  const [sort, setSort] = useState({ key: 'date', dir: 'desc' });
  const [page, setPage] = useState(1);
  const [openId, setOpenId] = useState(null);
  const [selected, setSelected] = useState([]);
  const [notice, setNotice] = useState(null);

  const update = (next) => {
    const merged = new URLSearchParams(params);
    for (const [k, v] of Object.entries(next)) v ? merged.set(k, v) : merged.delete(k);
    if (merged.get('status') === 'all') merged.delete('status');
    setParams(merged, { replace: true });
    setPage(1);
    setSelected([]); // a selection from another filter would be a surprise
    setNotice(null);
  };

  const filtered = useMemo(() => sortOrders(filterOrders(orders, { query, status }), sort.key, sort.dir), [orders, query, status, sort]);
  const view = paginate(filtered, page, PAGE_SIZE);
  const open = orders.find((o) => o.id === openId);

  const pageIds = view.rows.map((o) => o.id);
  const allOnPage = pageIds.length > 0 && pageIds.every((id) => selected.includes(id));
  const moves = sharedNextStatuses(orders, selected);

  const toggleSort = (key) => {
    setSort((s) => (s.key === key ? { key, dir: s.dir === 'asc' ? 'desc' : 'asc' } : { key, dir: key === 'customer' || key === 'id' ? 'asc' : 'desc' }));
    setPage(1);
  };

  const toggleRow = (id) => {
    setSelected((ids) => (ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]));
    setNotice(null);
  };

  const togglePage = () => {
    setSelected((ids) => (allOnPage ? ids.filter((x) => !pageIds.includes(x)) : [...new Set([...ids, ...pageIds])]));
    setNotice(null);
  };

  const runBulk = (nextStatus) => {
    if (nextStatus === 'cancelled' && !window.confirm(`Cancel ${selected.length} orders?`)) return;
    const report = applyBulkStatus(orders, selected, nextStatus);
    setStatusMany(selected, nextStatus);
    setNotice({ status: nextStatus, ...report });
    setSelected([]);
  };

  const exportCSV = () => {
    const blob = new Blob([ordersToCSV(filtered)], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = 'orders.csv'; a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <>
      <div className="page-head">
        <h1>Orders</h1>
        <button className="btn btn-outline" onClick={exportCSV} disabled={!filtered.length}>Export CSV ({filtered.length})</button>
      </div>

      <SavedViews />

      <div className="filters">
        <input type="search" placeholder="Search order, name or email" value={query} onChange={(e) => update({ q: e.target.value })} aria-label="Search orders" />
        <select value={status} onChange={(e) => update({ status: e.target.value })} aria-label="Filter by status">
          <option value="all">All statuses</option>
          {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>

      {notice && (
        <div className={`notice${notice.skipped.length ? ' notice-warn' : ''}`} role="status">
          <span>
            {notice.changed.length
              ? `Marked ${notice.changed.length} ${notice.changed.length === 1 ? 'order' : 'orders'} ${notice.status}.`
              : `No orders were marked ${notice.status}.`}
            {notice.skipped.length > 0 && (
              <> {notice.skipped.length} left alone: {notice.skipped.map((s) => `${s.id} is ${s.from ?? 'no longer listed'}`).join(', ')}.</>
            )}
          </span>
          <button className="btn btn-ghost btn-small" onClick={() => setNotice(null)} aria-label="Dismiss">✕</button>
        </div>
      )}

      {selected.length > 0 && (
        <div className="bulk-bar">
          <strong>{selected.length} selected</strong>
          {moves.length > 0 ? (
            <div className="actions">
              {moves.map((s) => (
                <button key={s} className={`btn btn-small ${s === 'cancelled' ? 'btn-danger' : ''}`} onClick={() => runBulk(s)}>
                  Mark {s}
                </button>
              ))}
            </div>
          ) : (
            <span className="muted small">These orders have no next step in common.</span>
          )}
          <button className="btn btn-outline btn-small" onClick={() => setSelected([])}>Clear</button>
        </div>
      )}

      <div className="card table-wrap">
        <table>
          <thead>
            <tr>
              <th className="col-check">
                <input type="checkbox" checked={allOnPage} onChange={togglePage} aria-label="Select every order on this page" />
              </th>
              {COLUMNS.map(([key, label]) => (
                <th key={key} aria-sort={sort.key === key ? (sort.dir === 'asc' ? 'ascending' : 'descending') : 'none'}>
                  <button className="th-btn" onClick={() => toggleSort(key)}>
                    {label} {sort.key === key ? (sort.dir === 'asc' ? '▲' : '▼') : ''}
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {view.rows.map((o) => {
              const picked = selected.includes(o.id);
              return (
                <tr key={o.id} className={picked ? 'is-selected' : ''} tabIndex={0} onClick={() => setOpenId(o.id)} onKeyDown={(e) => e.key === 'Enter' && setOpenId(o.id)}>
                  <td className="col-check" onClick={(e) => e.stopPropagation()}>
                    <input type="checkbox" checked={picked} onChange={() => toggleRow(o.id)} aria-label={`Select order ${o.id}`} />
                  </td>
                  <td>{o.id}</td>
                  <td>{formatDate(o.date)}</td>
                  <td>{o.customer.name}<br /><span className="muted small">{o.customer.email}</span></td>
                  <td>{formatMoneyExact(o.total)}</td>
                  <td><StatusBadge status={o.status} /></td>
                </tr>
              );
            })}
            {!view.rows.length && <tr><td colSpan="6" className="empty">No orders match these filters.</td></tr>}
          </tbody>
        </table>
      </div>

      <div className="pager">
        <span className="muted">{view.total} orders · page {view.page} of {view.pages}</span>
        <div>
          <button className="btn btn-outline btn-small" disabled={view.page <= 1} onClick={() => setPage(view.page - 1)}>Previous</button>{' '}
          <button className="btn btn-outline btn-small" disabled={view.page >= view.pages} onClick={() => setPage(view.page + 1)}>Next</button>
        </div>
      </div>

      {open && <OrderDrawer order={open} onClose={() => setOpenId(null)} onStatus={setStatus} />}
    </>
  );
}
