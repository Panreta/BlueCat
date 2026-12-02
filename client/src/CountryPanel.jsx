import { useEffect, useRef, useState } from 'react';
import { api, CATEGORIES, categoryOf } from './api.js';
import EntryForm from './EntryForm.jsx';
import MediaGallery from './MediaGallery.jsx';

export default function CountryPanel({ country, clickPoint, focusEntryId, onClose, onChanged, requestPick }) {
  const [entries, setEntries] = useState(null);
  const [filter, setFilter] = useState('all');
  const [editing, setEditing] = useState(null); // null | 'new' | entry
  const [error, setError] = useState('');
  const listRef = useRef();

  const load = () => api.entriesFor(country).then(setEntries).catch((e) => setError(e.message));
  useEffect(() => void load(), [country]);

  useEffect(() => {
    if (!focusEntryId || !entries) return;
    setFilter('all');
    requestAnimationFrame(() =>
      listRef.current?.querySelector(`[data-id="${focusEntryId}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }),
    );
  }, [focusEntryId, entries]);

  const saved = async () => {
    setEditing(null);
    await load();
    onChanged();
  };

  const remove = async (entry) => {
    if (!confirm(`Delete "${entry.title}" and its ${entry.media.length} file(s)?`)) return;
    await api.remove(entry.id);
    await load();
    onChanged();
  };

  const countsBy = Object.fromEntries(CATEGORIES.map((c) => [c.id, 0]));
  entries?.forEach((e) => countsBy[e.category]++);
  const shown = entries?.filter((e) => filter === 'all' || e.category === filter) ?? [];

  return (
    <section className="panel">
      <header className="panel-head">
        <div>
          <small>Country</small>
          <h2>{country}</h2>
        </div>
        <button className="icon-btn" onClick={onClose} aria-label="Close">✕</button>
      </header>

      {editing ? (
        <EntryForm
          country={country}
          entry={editing === 'new' ? null : editing}
          defaultCategory={filter === 'all' ? 'general' : filter}
          defaultPoint={clickPoint}
          requestPick={requestPick}
          onCancel={() => setEditing(null)}
          onSaved={saved}
        />
      ) : (
        <>
          <nav className="tabs">
            <button className={filter === 'all' ? 'on' : ''} onClick={() => setFilter('all')}>
              All <span>{entries?.length ?? 0}</span>
            </button>
            {CATEGORIES.map((c) => (
              <button key={c.id} className={filter === c.id ? 'on' : ''} onClick={() => setFilter(c.id)}>
                {c.icon} {c.label} <span>{countsBy[c.id]}</span>
              </button>
            ))}
          </nav>

          <button className="btn primary block" onClick={() => setEditing('new')}>
            + New {filter === 'all' ? '' : categoryOf(filter).label.toLowerCase() + ' '}entry
          </button>

          {error && <p className="error">{error}</p>}

          <div className="entries" ref={listRef}>
            {entries === null && <p className="muted">Loading…</p>}
            {entries && shown.length === 0 && (
              <div className="empty">
                <p>Nothing recorded {filter === 'all' ? `about ${country}` : `in ${categoryOf(filter).label}`} yet.</p>
                <p className="muted">Write what you learned about its cities, culture, nation and language.</p>
              </div>
            )}
            {shown.map((e) => (
              <article key={e.id} data-id={e.id} className={e.id === focusEntryId ? 'entry focus' : 'entry'}>
                <div className="entry-meta">
                  <span className={`chip ${e.category}`}>{categoryOf(e.category).icon} {categoryOf(e.category).label}</span>
                  {e.city && <span className="muted">📍 {e.city}</span>}
                  {e.visited_on && <span className="muted">🗓 {e.visited_on}</span>}
                </div>
                <h3>{e.title}</h3>
                {e.body && <p className="body">{e.body}</p>}
                <MediaGallery media={e.media} />
                <footer>
                  <small className="muted">Updated {new Date(e.updated_at + 'Z').toLocaleString()}</small>
                  <div>
                    <button className="btn ghost" onClick={() => setEditing(e)}>Edit</button>
                    <button className="btn ghost danger" onClick={() => remove(e)}>Delete</button>
                  </div>
                </footer>
              </article>
            ))}
          </div>
        </>
      )}
    </section>
  );
}
