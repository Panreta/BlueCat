import { useEffect, useState } from 'react';
import { api, categoryOf } from './api.js';

export default function Sidebar({ summary, onOpen }) {
  const [q, setQ] = useState('');
  const [results, setResults] = useState(null);
  const [open, setOpen] = useState(true);

  useEffect(() => {
    if (!q.trim()) return setResults(null);
    const t = setTimeout(() => api.search(q.trim()).then(setResults).catch(() => setResults([])), 250);
    return () => clearTimeout(t);
  }, [q]);

  const total = summary.countries.reduce((s, c) => s + c.count, 0);
  const sorted = [...summary.countries].sort((a, b) => b.count - a.count);

  return (
    <aside className={open ? 'sidebar' : 'sidebar collapsed'}>
      <header className="brand" onClick={() => setOpen((o) => !o)} title="Toggle sidebar">
        <span className="logo">🌍</span>
        <div>
          <h1>BlueCat</h1>
          <p>My understanding of the world</p>
        </div>
        <span className="chev">{open ? '‹' : '›'}</span>
      </header>

      {open && (
        <>
          <div className="stats">
            <div><b>{summary.countries.length}</b><span>countries</span></div>
            <div><b>{total}</b><span>entries</span></div>
            <div><b>{summary.pins.length}</b><span>places</span></div>
          </div>

          <input
            className="search"
            placeholder="Search notes, cities, countries…"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />

          {results ? (
            <ul className="list">
              {results.length === 0 && <li className="muted">No matches</li>}
              {results.map((r) => (
                <li key={r.id} onClick={() => onOpen(r.country, r.id)}>
                  <span>{categoryOf(r.category).icon}</span>
                  <div>
                    <b>{r.title}</b>
                    <small>{[r.city, r.country].filter(Boolean).join(', ')}</small>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <ul className="list">
              {sorted.length === 0 && (
                <li className="muted hint">Click any country on the globe to write your first entry.</li>
              )}
              {sorted.map((c) => (
                <li key={c.country} onClick={() => onOpen(c.country)}>
                  <span className="dot" />
                  <div><b>{c.country}</b></div>
                  <span className="count">{c.count}</span>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </aside>
  );
}
