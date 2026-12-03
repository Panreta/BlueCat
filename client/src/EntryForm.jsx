import { useState } from 'react';
import { api, CATEGORIES } from './api.js';
import MediaGallery from './MediaGallery.jsx';
import { findCity } from './places.js';
import { provincesFor } from './provinces.js';

const OTHER = '__other__';
const near = (a, b) => a && b && Math.abs(a.lat - b.lat) < 0.5 && Math.abs(a.lng - b.lng) < 0.5;

export default function EntryForm({
  country, entry, cities = [], defaultCategory, defaultCity = '', defaultPoint, requestPick, onCancel, onSaved,
}) {
  const initialCity = entry?.city ?? defaultCity;
  const initialMatch = findCity(cities, initialCity);
  const [form, setForm] = useState(() => ({
    category: entry?.category ?? defaultCategory,
    title: entry?.title ?? '',
    city: initialMatch?.name ?? initialCity ?? '',
    visited_on: entry?.visited_on ?? '',
    body: entry?.body ?? '',
  }));
  const [point, setPoint] = useState(() =>
    entry ? (entry.lat != null ? { lat: entry.lat, lng: entry.lng } : null) : defaultPoint,
  );
  const [typing, setTyping] = useState(() => !!initialCity && !initialMatch);
  const [media, setMedia] = useState(entry?.media ?? []);
  const [files, setFiles] = useState([]);
  const [dragging, setDragging] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  // Choosing a known city moves the pin onto it.
  const matched = findCity(cities, form.city);
  const cityPoint = matched?.lat != null ? { lat: matched.lat, lng: matched.lng } : null;
  const chooseCity = (name) => {
    setForm((f) => ({ ...f, city: name }));
    const c = findCity(cities, name);
    if (c?.lat != null) setPoint({ lat: c.lat, lng: c.lng });
    else if (!name) setPoint(null);
  };
  // Countries with provinces list cities under their province; others split guide / your own.
  const byProvince = provincesFor(country).length > 0;
  const grouped = (c) => byProvince && provincesFor(country).some((p) => p.name === c.region);
  const guide = cities.filter((c) => c.guide && !grouped(c)).sort((a, b) => a.name.localeCompare(b.name));
  const mine = cities.filter((c) => !c.guide && !grouped(c)).sort((a, b) => a.name.localeCompare(b.name));
  const addFiles = (list) => {
    const picked = Array.from(list); // copy now: the input's FileList is cleared right after
    setFiles((fs) => [...fs, ...picked]);
  };

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    const fields = { ...form, country, lat: point?.lat ?? '', lng: point?.lng ?? '' };
    try {
      if (entry) await api.update(entry.id, fields, files);
      else await api.create(fields, files);
      onSaved();
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  };

  const removeExisting = async (m) => {
    if (!confirm(`Remove ${m.original_name}?`)) return;
    await api.removeMedia(m.id);
    setMedia((ms) => ms.filter((x) => x.id !== m.id));
  };

  return (
    <form className="entry-form" onSubmit={submit}>
      <h3>{entry ? 'Edit entry' : 'New entry'}</h3>

      <div className="cat-picker">
        {CATEGORIES.map((c) => (
          <label key={c.id} className={form.category === c.id ? 'on' : ''}>
            <input type="radio" name="category" value={c.id} checked={form.category === c.id} onChange={set('category')} />
            {c.icon} {c.label}
          </label>
        ))}
      </div>

      <label>
        Title
        <input required value={form.title} onChange={set('title')} placeholder="e.g. Why Germans love Feierabend" />
      </label>

      <div className="row">
        <label>
          City / place
          {cities.length > 0 && (
            <select
              value={typing ? OTHER : matched?.name ?? form.city}
              onChange={(e) => {
                const v = e.target.value;
                setTyping(v === OTHER);
                chooseCity(v === OTHER ? '' : v);
              }}
            >
              <option value="">Whole country (no city)</option>
              {provincesFor(country).map((p) => {
                const inProv = cities.filter((c) => c.region === p.name).sort((a, b) => a.name.localeCompare(b.name));
                return inProv.length ? (
                  <optgroup key={p.name} label={`${p.name} ${p.local}`}>
                    {inProv.map((c) => <option key={c.name} value={c.name}>{c.name}</option>)}
                  </optgroup>
                ) : null;
              })}
              {!byProvince && guide.length > 0 && (
                <optgroup label="City guide">
                  {guide.map((c) => (
                    <option key={c.name} value={c.name}>{c.name}{c.region && c.region !== c.name ? ` · ${c.region}` : ''}</option>
                  ))}
                </optgroup>
              )}
              {mine.length > 0 && (
                <optgroup label="Your places">
                  {mine.map((c) => <option key={c.name} value={c.name}>{c.name}</option>)}
                </optgroup>
              )}
              <option value={OTHER}>Other place…</option>
            </select>
          )}
          {(typing || cities.length === 0) && (
            <input
              value={form.city}
              onChange={(e) => chooseCity(e.target.value)}
              placeholder="Type the place name"
              autoFocus={typing}
            />
          )}
        </label>
        <label>
          Date
          <input type="date" value={form.visited_on} onChange={set('visited_on')} />
        </label>
      </div>

      <label>
        Notes: what did you understand?
        <textarea
          rows={8}
          value={form.body}
          onChange={set('body')}
          placeholder="History, people, customs, food, phrases you learned, surprises…"
        />
      </label>

      <div className="location">
        <span>📍 Pin on globe</span>
        {point ? (
          <code>{point.lat.toFixed(3)}, {point.lng.toFixed(3)}</code>
        ) : (
          <span className="muted">none</span>
        )}
        <button type="button" className="btn ghost" onClick={() => requestPick(setPoint)}>
          {point ? 'Move' : 'Pick'}
        </button>
        {point && <button type="button" className="btn ghost" onClick={() => setPoint(null)}>Clear</button>}
      </div>
      {cityPoint && !near(point, cityPoint) && (
        <p className="pin-warn">
          {point ? `The pin isn't on ${matched.name}.` : `No pin yet.`}{' '}
          <button type="button" className="btn ghost" onClick={() => setPoint(cityPoint)}>
            Put pin on {matched.name}
          </button>
        </p>
      )}
      {!cityPoint && form.city && !point && (
        <p className="muted small">Tip: use Pick to place {form.city} on the globe.</p>
      )}

      <div
        className={dragging ? 'dropzone over' : 'dropzone'}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          addFiles(e.dataTransfer.files);
        }}
      >
        <label className="file-btn">
          <input type="file" multiple onChange={(e) => { addFiles(e.target.files); e.target.value = ''; }} />
          Drop photos, videos or files here, or <u>browse</u>
        </label>
        {files.length > 0 && (
          <ul className="pending">
            {files.map((f, i) => (
              <li key={i}>
                {f.type.startsWith('image/') ? '🖼' : f.type.startsWith('video/') ? '🎬' : '📄'} {f.name}
                <button type="button" className="icon-btn small" onClick={() => setFiles((fs) => fs.filter((_, j) => j !== i))}>✕</button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {media.length > 0 && (
        <div>
          <small className="muted">Attached</small>
          <MediaGallery media={media} onRemove={removeExisting} />
        </div>
      )}

      {error && <p className="error">{error}</p>}

      <div className="actions">
        <button type="button" className="btn ghost" onClick={onCancel} disabled={saving}>Cancel</button>
        <button type="submit" className="btn primary" disabled={saving}>
          {saving ? 'Saving…' : entry ? 'Save changes' : 'Save entry'}
        </button>
      </div>
    </form>
  );
}
