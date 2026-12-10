import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useOrders } from '../hooks/useOrders.jsx';
import { dailyRevenue, ordersInRange, percentChange, previousRange, statusBreakdown, summarize, topProducts } from '../lib/stats.js';
import { PRESETS, presetRange, validateRange } from '../lib/range.js';
import { STATUSES } from '../lib/orders.js';
import { formatDate, formatMoney } from '../lib/format.js';
import KpiCard from '../components/KpiCard.jsx';
import LineChart from '../components/LineChart.jsx';
import SavedViews from '../components/SavedViews.jsx';

export default function Overview() {
  const { orders, today } = useOrders();
  // The range lives in the URL, like the order filters, so a view can be shared or refreshed.
  const [params, setParams] = useSearchParams();
  const presetDays = PRESETS.includes(Number(params.get('days'))) ? Number(params.get('days')) : 30;
  const custom = Boolean(params.get('from') && params.get('to'));
  const checked = custom ? validateRange(params.get('from'), params.get('to'), today) : null;
  // A range that does not validate never reaches the chart: the last good one stays applied.
  const applied = checked && !checked.error ? checked : presetRange(today, presetDays);
  const [draft, setDraft] = useState(null);
  const error = draft ? validateRange(draft.from, draft.to, today).error ?? null : null;

  const setPreset = (days) => {
    setDraft(null);
    setParams({ days: String(days) }, { replace: true });
  };
  const openCustom = () => {
    const next = { from: applied.from, to: applied.to };
    setDraft(next);
    setParams(next, { replace: true });
  };
  const setDate = (key, value) => {
    const next = { ...(draft ?? { from: applied.from, to: applied.to }), [key]: value };
    setDraft(next);
    if (!validateRange(next.from, next.to, today).error) setParams(next, { replace: true });
  };

  const data = useMemo(() => {
    const { from, to } = applied;
    const prev = previousRange(from, to);
    const current = ordersInRange(orders, from, to);
    const before = ordersInRange(orders, prev.from, prev.to);
    const now = summarize(current), then = summarize(before);
    return {
      now,
      change: {
        revenue: percentChange(now.revenue, then.revenue),
        orders: percentChange(now.orders, then.orders),
        avgOrder: percentChange(now.avgOrder, then.avgOrder),
        cancelRate: percentChange(now.cancelRate, then.cancelRate),
      },
      points: dailyRevenue(current, from, to),
      statuses: statusBreakdown(current, STATUSES),
      products: topProducts(current),
    };
  }, [orders, applied.from, applied.to]);

  const maxCount = Math.max(...data.statuses.map((s) => s.count), 1);
  const maxRev = Math.max(...data.products.map((p) => p.revenue), 1);

  return (
    <>
      <div className="page-head">
        <h1>Overview</h1>
        <div className="seg" role="group" aria-label="Time range">
          {PRESETS.map((d) => (
            <button key={d} className={!custom && d === presetDays ? 'on' : ''} onClick={() => setPreset(d)}>Last {d} days</button>
          ))}
          <button className={custom ? 'on' : ''} onClick={openCustom}>Custom</button>
        </div>
      </div>

      <SavedViews />

      {custom && (
        <div className="range-bar">
          <label>From <input type="date" value={draft?.from ?? applied.from} max={today} onChange={(e) => setDate('from', e.target.value)} /></label>
          <label>To <input type="date" value={draft?.to ?? applied.to} max={today} onChange={(e) => setDate('to', e.target.value)} /></label>
          {error
            ? <span className="error small" role="alert">{error}</span>
            : <span className="muted small">Showing {applied.days} days</span>}
        </div>
      )}

      <p className="muted small range-note">
        {formatDate(applied.from)} to {formatDate(applied.to)} ({applied.days} days), compared with the {applied.days} days before.
      </p>

      <div className="kpis">
        <KpiCard label="Revenue" value={formatMoney(data.now.revenue)} change={data.change.revenue} />
        <KpiCard label="Orders" value={data.now.orders} change={data.change.orders} />
        <KpiCard label="Average order" value={formatMoney(data.now.avgOrder)} change={data.change.avgOrder} />
        <KpiCard label="Cancel rate" value={`${(data.now.cancelRate * 100).toFixed(1)}%`} change={data.change.cancelRate} invert />
      </div>

      <section className="card">
        <h2>Daily revenue</h2>
        <LineChart points={data.points} />
      </section>

      <div className="two-col">
        <section className="card">
          <h2>Orders by status</h2>
          <ul className="bars">
            {data.statuses.map((s) => (
              <li key={s.status}>
                <Link to={`/orders?status=${s.status}`}>{s.status}</Link>
                <div className="bar"><div className={`fill fill-${s.status}`} style={{ width: `${(s.count / maxCount) * 100}%` }} /></div>
                <span>{s.count}</span>
              </li>
            ))}
          </ul>
        </section>
        <section className="card">
          <h2>Top products</h2>
          <ul className="bars">
            {data.products.map((p) => (
              <li key={p.name}>
                <span title={p.name} className="ellipsis">{p.name}</span>
                <div className="bar"><div className="fill" style={{ width: `${(p.revenue / maxRev) * 100}%` }} /></div>
                <span>{formatMoney(p.revenue)}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </>
  );
}
