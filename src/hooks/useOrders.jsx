import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { generateOrders, initialProducts } from '../data/seed.js';
import { toISO } from '../lib/dates.js';
import { updateStatus } from '../lib/orders.js';
import { applyBulkStatus } from '../lib/bulk.js';
import { DEMO_USER } from '../lib/auth.js';
import { restock as restockProduct } from '../lib/products.js';

const KEY = 'orbit-admin-orders-v1';
const OrdersContext = createContext(null);

// Saved state from before the products page has orders but no stock, so stock starts from the seed.
function load(today) {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    if (saved && saved.today === today && Array.isArray(saved.orders)) {
      return { orders: saved.orders, products: Array.isArray(saved.products) ? saved.products : initialProducts };
    }
  } catch {
    // corrupted storage: fall through to fresh data
  }
  return { orders: generateOrders(today), products: initialProducts };
}

// Every status change is stamped with the time and the account that made it.
const changeMeta = () => ({ at: new Date().toISOString(), by: DEMO_USER.email });

export function OrdersProvider({ children }) {
  const today = toISO(new Date());
  const [state, setState] = useState(() => load(today));

  useEffect(() => {
    localStorage.setItem(KEY, JSON.stringify({ today, ...state }));
  }, [today, state]);

  const value = useMemo(
    () => ({
      orders: state.orders,
      products: state.products,
      today,
      setStatus: (id, status) => setState((s) => ({ ...s, orders: updateStatus(s.orders, id, status, changeMeta()) })),
      setStatusMany: (ids, status) => setState((s) => ({ ...s, orders: applyBulkStatus(s.orders, ids, status, changeMeta()).orders })),
      restock: (id, units) => setState((s) => ({ ...s, products: restockProduct(s.products, id, units) })),
      reset: () => setState({ orders: generateOrders(today), products: initialProducts }),
    }),
    [state, today]
  );
  return <OrdersContext.Provider value={value}>{children}</OrdersContext.Provider>;
}

export const useOrders = () => useContext(OrdersContext);
