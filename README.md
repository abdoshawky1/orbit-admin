# Orbit Admin: sales dashboard for an online shop

An admin dashboard for a small online shop. The owner sees revenue and order trends at a glance, then finds, updates and bulk-updates orders.

**Live demo:** https://orbit-admin-cyan.vercel.app · Demo login: `admin@orbit.demo` / `orbit-demo`

Link previews use `public/og.jpg` (1200x630) plus the Open Graph tags in `index.html`, so a shared link shows a card rather than a bare URL.

![Overview](docs/overview.png)
![Orders](docs/orders.png)
![Products](docs/products.png)
![Customers](docs/customers.png)

## What it does

- **Overview:** revenue, orders, average order value and cancel rate for the last 7, 30 or 90 days, or any custom range you pick, each compared with the previous period of the same length. Daily revenue chart with hover readout, orders by status, top products.
- **Orders:** search by order number, name or email; filter by status; sort any column; pagination; export the filtered list as CSV. Select rows to move several orders at once (mark paid, shipped or cancelled) with a summary of what changed.
- **Products:** stock levels for the catalogue with units sold and revenue from the orders, an out/low/in-stock filter, and a restock button that adds units and is saved in the browser.
- **Customers:** every customer in the order data, with how many orders they placed, what they spent, their average order and their last order. Search, sort any column, paginate, export as CSV. Clicking a customer opens their orders.
- **Order detail:** items, totals and customer, plus a status history. Move an order forward (paid, shipped, delivered) or cancel it, with a confirmation for cancelling; every move is recorded with the time and the account that made it.
- **Bulk actions:** tick orders, or tick the header to take the whole page. The toolbar only offers steps every selected order can take, so it never silently half-applies.
- **Saved views:** save the filters you use every day and reopen them with one click. A view is just the URL, so it also survives refresh, sharing and the back button.
- **Sign-in screen** with protected routes.
- **Phone friendly:** layout, tables and cards adapt to small screens; wide tables scroll inside their card instead of pushing the page sideways.

## How it works

- **React + Vite + React Router.** Filters and the overview's date range live in the URL (`/orders?status=paid&q=omar`, `/?from=2026-11-01&to=2026-11-29`), so a view survives refresh and can be shared. The status bars on the overview link to filtered views.
- **A saved view is the URL, nothing more** (`src/lib/views.js`). Saving stores a path and a query string plus a name built from the filters (Orders: Paid, "omar"), so reopening one behaves exactly like following a link and there is no second source of truth to keep in step. Names are derived, duplicates collapse, and whatever comes back out of localStorage is treated as untrusted.
- **A custom range is checked before it is used** (`src/lib/range.js`): both dates must exist, the start cannot be after the end, the end cannot be in the future, and the range is capped at 366 days. An invalid pair shows the reason and leaves the last good range on screen, so the numbers never flicker to something wrong.
- **All logic is outside the components** (`src/lib`) and covered by tests: filtering, sorting, pagination, status rules, revenue stats, stock levels, customer totals, CSV export.
- **Stock is one number per product** (`src/lib/products.js`): out at zero, low at ten or below, in stock above that. Restocking is a pure function that refuses anything that is not a positive whole number, so the button cannot drive stock negative.
- **Customers are built from the orders** (`src/lib/customers.js`): the demo has no separate customer table, so one function groups orders by email and totals spend, orders and dates. Cancelled orders count as orders placed but not as spend, the same rule the overview uses.
- **Cancelled orders never count as revenue**, customers or average order value. One function (`countsAsRevenue`) decides this, so the numbers cannot disagree.
- **Status changes follow rules.** Orders only move forward, and can be cancelled only before they ship. Invalid moves are ignored in the logic, not only hidden in the UI, and a refused move leaves no history entry behind.
- **Every accepted move is appended, never overwritten** (`recordChange` in `src/lib/orders.js`): from, to, timestamp and account. Single moves and bulk moves write the same entry through the same function, so the drawer shows one honest trail however the change was made.
- **Bulk changes are the same rules, run many times** (`src/lib/bulk.js`). The toolbar offers only the steps shared by every selected order, and the apply function reports what it changed, what it left alone and why, instead of failing silently on the part it could not do.
- **Period comparison** returns `n/a` instead of infinity when the previous period has no data.
- **Charts are hand-written SVG.** No chart library: nothing hidden, small bundle (about 88 kB gzipped total).
- **CSV export escapes quotes and commas**, and neutralises cells that start with `=`, `+`, `-` or `@` so a malicious customer name cannot run as a spreadsheet formula.
- **Dates are local `YYYY-MM-DD` strings**, not UTC timestamps.

## Tradeoffs and what I would do next

- **The data is fake.** About 1,000 orders from about 370 customers are generated in the browser from a fixed random seed, so the demo looks the same each time. Status changes are saved in localStorage only. A real version needs an API and a database.
- **The login is a demo.** It compares against a hard-coded password in the browser and protects nothing. A real version verifies credentials on a server and uses a session cookie or token, with server-side checks on every request.
- **Stock is a number, not a warehouse.** There are no purchase orders, suppliers, lead times or reservations, and stock does not drop when an order comes in (the orders are generated, not placed). A real version needs receiving, reservations and an audit trail.
- **Customers are read-only.** They are derived from orders, so there is no way to edit a customer or keep a note on one. A real shop has a customers table and this page would read it.
- **No tests for the React components yet.** The logic is tested; UI is checked by hand and with screenshots.
- **No undo on a bulk change.** The move is immediate, though the order keeps a trail of what changed and when. A real shop would also want a short undo window.
- **The trail is only as good as the login.** It records the one demo account, in this browser, so it proves what happened but not who did it. Real accountability needs server-side changes tied to real staff accounts.
- **Saved views belong to one browser, not one person.** They are kept in localStorage, so they do not follow the manager to another machine and a second user of the same laptop would see them. A real version stores them per user on the server.
- **Next:** a server-side audit log tied to real staff accounts, saved views on the server, a receiving flow behind the restock button, and a real backend.

## Run it locally

```bash
npm install
npm run dev      # http://localhost:5173
npm test         # 54 tests on the logic in src/lib
npm run build
```

## Structure

```
src/
  pages/        Login, Overview, Orders, Products, Customers
  components/   Layout, KpiCard, LineChart, StatusBadge, OrderDrawer, SavedViews
  hooks/        useAuth, useOrders (state + localStorage), useSavedViews
  lib/          orders, bulk, views, products, customers, stats, range, csv, dates, format, auth (+ tests)
  data/         seeded demo data generator
```
