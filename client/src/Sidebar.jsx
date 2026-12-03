import { useEffect, useState } from 'react';
import { api, categoryOf, LOCAL_MODE } from './api.js';
import SpotIcon from './SpotIcon.jsx';
import { CITY_GUIDE, matchScore } from './places.js';
import { countries, displayName } from './geo.js';

const SHORT = { 'United States of America': 'USA', 'United Kingdom': 'UK' };

export default function Sidebar({ summary, visits, visited, onOpen, onOpenCity, onImported }) {
  const [q, setQ] = useState('');
  const [results, setResults] = useState(null);
  const [open, setOpen] = useState(true);
  const [show, setShow] = useState('all');

  useEffect(() => {
    if (!q.trim()) return setResults(null);
    const t = setTimeout(() => api.search(q.trim()).then(setResults).catch(() => setResults([])), 250);
    return () => clearTimeout(t);
  }, [q]);

  // Places to fly to: guide cities, your own cities, then countries, best matches first.
  const placeHits = (() => {
    if (!q.trim()) return [];
    const cities = [
      ...Object.entries(CITY_GUIDE).flatMap(([country, list]) => list.map((c) => ({ ...c, country }))),
      ...summary.places.map((p) => ({ name: p.name, local: '', region: p.region, country: p.country })),
    ].map((c) => ({ kind: 'city', ...c, score: matchScore(q, c.name, c.local) + 0.5 }));
    const lands = countries.map((f) => f.properties.name).map((name) => ({
      kind: 'country', name, country: name, score: matchScore(q, name, displayName(name)),
    }));
    return [...cities, ...lands].filter((h) => h.score >= 1).sort((a, b) => b.score - a.score).slice(0, 8);
  })();
  const go = (h) => (h.kind === 'city' ? onOpenCity(h.country, h.name) : onOpen(h.country));

  const exportBackup = async () => {
    const blob = await api.exportAll();
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `bluecat-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
  };

  const importBackup = async (e) => {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file) return;
    try {
      const n = await api.importAll(file);
      alert(`Imported ${n} entries.`);
      onImported();
    } catch (err) {
      alert(`Import failed: ${err.message}`);
    }
  };

  const total = summary.countries.reduce((s, c) => s + c.count, 0);
  const counts = Object.fromEntries(summary.countries.map((c) => [c.country, c.count]));
  const cityVisits = [...visits].filter((k) => k.startsWith('city:')).length;
  const rows = [...new Set([...Object.keys(counts), ...visited])]
    .map((country) => ({ country, count: counts[country] ?? 0, been: visited.has(country) }))
    .filter((r) => show === 'all' || (show === 'been') === r.been)
    .sort((a, b) => b.been - a.been || b.count - a.count || a.country.localeCompare(b.country));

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
            <div><b>{visited.size}</b><span>countries been</span></div>
            <div><b>{cityVisits}</b><span>cities been</span></div>
            <div><b>{total}</b><span>entries</span></div>
          </div>

          <div className="guides">
            <small className="muted">City guides</small>
            <div>
              {Object.keys(CITY_GUIDE).map((c) => (
                <button key={c} className="btn ghost" onClick={() => onOpen(c)}>{SHORT[c] ?? displayName(c)}</button>
              ))}
            </div>
          </div>

          <input
            className="search"
            placeholder="Go to a city or country, or search notes…"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && placeHits[0]) go(placeHits[0]);
              if (e.key === 'Escape') setQ('');
            }}
          />

          {q.trim() ? (
            <ul className="list">
              {placeHits.length > 0 && <li className="list-head muted">Places</li>}
              {placeHits.map((h) => (
                <li key={`${h.kind}:${h.country}/${h.name}`} onClick={() => go(h)}>
                  <span>{h.kind === 'city' ? '📍' : '🌐'}</span>
                  <div>
                    <b>{h.kind === 'city' ? h.name : displayName(h.name)}{h.local && h.local !== h.name ? ` · ${h.local}` : ''}</b>
                    <small>{h.kind === 'city' ? [h.region !== h.name && h.region, displayName(h.country)].filter(Boolean).join(', ') : 'Country'}</small>
                  </div>
                </li>
              ))}
              {results?.length > 0 && <li className="list-head muted">Notes</li>}
              {placeHits.length === 0 && results?.length === 0 && <li className="muted">No matches</li>}
              {results?.map((r) => (
                <li key={r.id} onClick={() => onOpen(r.country, r.id)}>
                  <span>{categoryOf(r.category).icon}</span>
                  <div>
                    <b>{r.title}</b>
                    <small>{[r.city, displayName(r.country)].filter(Boolean).join(', ')}</small>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <>
              <div className="seg wide">
                {[['all', 'All'], ['been', 'Been there'], ['not', 'Notes only']].map(([id, label]) => (
                  <button key={id} className={show === id ? 'on' : ''} onClick={() => setShow(id)}>{label}</button>
                ))}
              </div>
              <ul className="list">
                {rows.length === 0 && (
                  <li className="muted hint">
                    {show === 'all'
                      ? 'Click any country on the globe to write your first entry or mark where you\'ve been.'
                      : 'Nothing here yet.'}
                  </li>
                )}
                {rows.map((r) => (
                  <li key={r.country} onClick={() => onOpen(r.country)}>
                    {r.been ? <SpotIcon size={9} /> : <span className="dot notes" />}
                    <div><b>{displayName(r.country)}</b></div>
                    {r.count > 0 && <span className="count">{r.count}</span>}
                  </li>
                ))}
              </ul>
            </>
          )}
          {LOCAL_MODE && (
            <footer className="backup">
              <small className="muted">Saved in this browser only. Export to back up or move devices.</small>
              <div>
                <button className="btn ghost" onClick={exportBackup}>⬇ Export</button>
                <label className="btn ghost">
                  ⬆ Import
                  <input type="file" accept="application/json,.json" hidden onChange={importBackup} />
                </label>
              </div>
            </footer>
          )}
        </>
      )}
    </aside>
  );
}
