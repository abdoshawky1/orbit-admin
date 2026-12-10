import { useEffect, useState } from 'react';
import { addView, normalizeViews, removeView } from '../lib/views.js';

const KEY = 'orbit-admin-views-v1';

// Saved views are a convenience for one person in one browser, so localStorage
// is the honest store here. A real version would keep them on the server per user.
export function useSavedViews() {
  const [views, setViews] = useState(() => {
    try {
      return normalizeViews(JSON.parse(localStorage.getItem(KEY)));
    } catch {
      return [];
    }
  });

  useEffect(() => {
    localStorage.setItem(KEY, JSON.stringify(views));
  }, [views]);

  return {
    views,
    save: (view) => setViews((current) => addView(current, view, `view-${Date.now().toString(36)}`)),
    remove: (id) => setViews((current) => removeView(current, id)),
  };
}
