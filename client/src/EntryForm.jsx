import { useState } from 'react';
import { api, CATEGORIES } from './api.js';
import MediaGallery from './MediaGallery.jsx';

export default function EntryForm({ country, entry, defaultCategory, defaultCity = '', defaultPoint, requestPick, onCancel, onSaved }) {
  const [form, setForm] = useState(() => ({
    category: entry?.category ?? defaultCategory,
    title: entry?.title ?? '',
    city: entry?.city ?? defaultCity,
    visited_on: entry?.visited_on ?? '',
    body: entry?.body ?? '',
  }));
  const [point, setPoint] = useState(() =>
    entry ? (entry.lat != null ? { lat: entry.lat, lng: entry.lng } : null) : defaultPoint,
  );
  const [media, setMedia] = useState(entry?.media ?? []);
  const [files, setFiles] = useState([]);
  const [dragging, setDragging] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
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
          <input value={form.city} onChange={set('city')} placeholder="e.g. Berlin" />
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
