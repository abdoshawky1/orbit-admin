import { useLocation, useNavigate } from 'react-router-dom';
import { useSavedViews } from '../hooks/useSavedViews.jsx';
import { describeView, viewKey } from '../lib/views.js';

// One row of saved views for the page you are on. A view is just the URL, which
// is why saving one costs almost nothing and reopening it behaves exactly like
// following a shared link.
export default function SavedViews() {
  const location = useLocation();
  const navigate = useNavigate();
  const { views, save, remove } = useSavedViews();

  const current = { path: location.pathname, params: location.search.replace(/^\?/, '') };
  const currentKey = viewKey(current);
  const saved = views.some((v) => viewKey(v) === currentKey);
  const plainPage = current.params === '';

  return (
    <div className="views">
      <span className="muted small">Saved views</span>
      {views.length === 0 && <span className="muted small">none yet</span>}
      {views.map((v) => (
        <span key={v.id} className={`view-chip${viewKey(v) === currentKey ? ' on' : ''}`}>
          <button className="view-open" onClick={() => navigate(`${v.path}${v.params ? `?${v.params}` : ''}`)}>{v.name}</button>
          <button className="view-remove" aria-label={`Remove ${v.name}`} title="Remove this view" onClick={() => remove(v.id)}>✕</button>
        </span>
      ))}
      <button
        className="btn btn-ghost btn-small"
        disabled={saved || plainPage}
        title={plainPage ? 'Filter or pick a range first' : undefined}
        onClick={() => save(current)}
      >
        {saved ? 'View saved' : 'Save this view'}
      </button>
    </div>
  );
}
