import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useOrders } from '../hooks/useOrders.jsx';
import { LOW_STOCK, buildProducts, filterProducts, sortProducts, stockStatus, stockSummary } from '../lib/products.js';
import { formatMoney, formatMoneyExact } from '../lib/format.js';

const RESTOCK_UNITS = 20;
const STATES = ['ok', 'low', 'out'];
const COLUMNS = [
  ['name', 'Product'], ['price', 'Price'], ['unitsSold', 'Sold'], ['revenue', 'Revenue'], ['stock', 'Stock'],
];

export default function Products() {
  const { orders, products, restock } = useOrders();
  const [params, setParams] = useSearchParams();
  const query = params.get('q') ?? '';
  const status = STATES.includes(params.get('status')) ? params.get('status') : 'all';
  const [sort, setSort] = useState({ key: 'stock', dir: 'asc' });

  const summary = useMemo(() => stockSummary(products), [products]);
  const rows = useMemo(
    () => sortProducts(filterProducts(buildProducts(products, orders), { query, status }), sort.key, sort.dir),
    [products, orders, query, status, sort]
  );

  const update = (next) => {
    const merged = new URLSearchParams(params);
    for (const [k, v] of Object.entries(next)) v ? merged.set(k, v) : merged.delete(k);
    setParams(merged, { replace: true });
  };

  const toggleSort = (key) => {
    setSort((s) => (s.key === key ? { key, dir: s.dir === 'asc' ? 'desc' : 'asc' } : { key, dir: key === 'name' ? 'asc' : 'desc' }));
  };

  return (
    <>
      <div className="page-head">
        <h1>Products</h1>
      </div>

      <p className="muted small">
        {summary.total} products · {summary.out} out of stock · {summary.low} low (at or below {LOW_STOCK}) · sold and revenue come from the orders in this demo.
      </p>

      <div className="filters">
        <input type="search" placeholder="Search product or id" value={query} onChange={(e) => update({ q: e.target.value })} aria-label="Search products" />
        <select value={status} onChange={(e) => update({ status: e.target.value })} aria-label="Filter by stock">
          <option value="all">All stock levels</option>
          <option value="out">Out of stock</option>
          <option value="low">Low stock</option>
          <option value="ok">In stock</option>
        </select>
      </div>

      <div className="card table-wrap">
        <table>
          <thead>
            <tr>
              {COLUMNS.map(([key, label]) => (
                <th key={key} aria-sort={sort.key === key ? (sort.dir === 'asc' ? 'ascending' : 'descending') : 'none'}>
                  <button className="th-btn" onClick={() => toggleSort(key)}>
                    {label} {sort.key === key ? (sort.dir === 'asc' ? '▲' : '▼') : ''}
                  </button>
                </th>
              ))}
              <th><span className="muted small">Restock</span></th>
            </tr>
          </thead>
          <tbody>
            {rows.map((p) => {
              const state = stockStatus(p.stock);
              return (
                <tr key={p.id}>
                  <td>{p.name}<br /><span className="muted small">{p.id}</span></td>
                  <td>{formatMoneyExact(p.price)}</td>
                  <td>{p.unitsSold}</td>
                  <td>{formatMoney(p.revenue)}</td>
                  <td>{p.stock}</td>
                  <td><span className={`badge badge-${state}`}>{state === 'ok' ? 'in stock' : state === 'low' ? 'low' : 'out'}</span></td>
                  <td><button className="btn btn-outline btn-small" onClick={() => restock(p.id, RESTOCK_UNITS)}>Add {RESTOCK_UNITS}</button></td>
                </tr>
              );
            })}
            {!rows.length && <tr><td colSpan="7" className="empty">No products match this search.</td></tr>}
          </tbody>
        </table>
      </div>

      <p className="muted small">Restocking is saved in your browser only, like the order status changes.</p>
    </>
  );
}
