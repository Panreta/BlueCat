import { useEffect, useRef, useState } from 'react';
import { api, CATEGORIES, categoryOf } from './api.js';
import EntryForm from './EntryForm.jsx';
import MediaGallery from './MediaGallery.jsx';
import FlagIcon from './FlagIcon.jsx';
import { cityKey, cityMatches, citiesFor, countryKey, visitState } from './places.js';

export default function CountryPanel({
  country, city: cityName, pins, visits, clickPoint, focusEntryId,
  onSelectCity, onToggleVisit, onClose, onChanged, requestPick,
}) {
  const [entries, setEntries] = useState(null);
  const [filter, setFilter] = useState('all');
  const [cityFilter, setCityFilter] = useState('all');
  const [editing, setEditing] = useState(null); // null | 'new' | entry
  const [error, setError] = useState('');
  const bodyRef = useRef();

  const load = () => api.entriesFor(country).then(setEntries).catch((e) => setError(e.message));
  useEffect(() => void load(), [country]);
  useEffect(() => setEditing(null), [cityName]);

  useEffect(() => {
    if (!focusEntryId || !entries) return;
    setFilter('all');
    requestAnimationFrame(() =>
      bodyRef.current?.querySelector(`[data-id="${focusEntryId}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }),
    );
  }, [focusEntryId, entries]);

  const cities = citiesFor(country, { pins, entries: entries ?? [] });
  const city = cityName ? cities.find((c) => c.name === cityName) : null;
  const vs = visitState(country, visits, cities);
  const beenCity = (c) => visits.has(cityKey(country, c.name));
  const notesIn = (c) => entries?.filter((e) => cityMatches(c, e.city)).length ?? 0;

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

  const scoped = city ? entries?.filter((e) => cityMatches(city, e.city)) : entries;
  const countsBy = Object.fromEntries(CATEGORIES.map((c) => [c.id, 0]));
  scoped?.forEach((e) => countsBy[e.category]++);
  const shown = scoped?.filter((e) => filter === 'all' || e.category === filter) ?? [];
  const shownCities = cities.filter((c) => cityFilter === 'all' || (cityFilter === 'been') === beenCity(c));

  const form = editing && (
    <EntryForm
      country={country}
      entry={editing === 'new' ? null : editing}
      defaultCategory={filter === 'all' ? (city ? 'city' : 'general') : filter}
      defaultCity={city?.name ?? ''}
      cities={cities}
      // A country-wide click spot isn't a meaningful place when we know its cities; pin on city choice instead.
      defaultPoint={city?.lat != null ? { lat: city.lat, lng: city.lng } : cities.some((c) => c.guide) ? null : clickPoint}
      requestPick={requestPick}
      onCancel={() => setEditing(null)}
      onSaved={saved}
    />
  );

  return (
    <section className="panel">
      <header className="panel-head">
        <div>
          {city ? (
            <button className="crumb" onClick={() => onSelectCity(null)}>‹ {country}</button>
          ) : (
            <small>Country</small>
          )}
          <h2>
            {city ? city.name : country}
            {city?.local && city.local !== city.name && <span className="local">{city.local}</span>}
          </h2>
          {city && (city.region || city.pop) && (
            <p className="sub">
              {[city.region, city.pop && `≈ ${city.pop >= 1 ? `${city.pop} million` : `${Math.round(city.pop * 1000)}k`} people`]
                .filter(Boolean)
                .join(' · ')}
            </p>
          )}
        </div>
        <button className="icon-btn" onClick={onClose} aria-label="Close">✕</button>
      </header>

      <div className="panel-body" ref={bodyRef}>
        {city ? (
          <VisitToggle
            been={beenCity(city)}
            label={city.name}
            onChange={(on) => onToggleVisit(cityKey(country, city.name), on)}
          />
        ) : (
          <VisitToggle
            been={vs.visited}
            label={country}
            locked={vs.visitedCities.length > 0}
            detail={vs.visitedCities.length ? `${vs.visitedCities.length} of ${cities.length} cities` : ''}
            onChange={(on) => onToggleVisit(countryKey(country), on)}
          />
        )}

        {city?.about && <p className="about">{city.about}</p>}

        {!city && cities.length > 0 && !editing && (
          <section className="cities">
            <div className="section-head">
              <h4>Cities <span className="muted">{vs.visitedCities.length}/{cities.length} visited</span></h4>
              <div className="seg">
                {[['all', 'All'], ['been', 'Been'], ['not', 'Not yet']].map(([id, label]) => (
                  <button key={id} className={cityFilter === id ? 'on' : ''} onClick={() => setCityFilter(id)}>{label}</button>
                ))}
              </div>
            </div>
            <div className="city-grid">
              {shownCities.map((c) => {
                const n = notesIn(c);
                return (
                  <button key={c.name} className={beenCity(c) ? 'city been' : 'city'} onClick={() => onSelectCity(c.name)} title={c.about ?? c.name}>
                    {beenCity(c) ? <FlagIcon size={14} /> : <i className="ring" />}
                    <span className="name">{c.name}</span>
                    {n > 0 && <span className="n">{n}</span>}
                  </button>
                );
              })}
              {shownCities.length === 0 && <p className="muted small">None here yet.</p>}
            </div>
          </section>
        )}

        {editing ? (
          form
        ) : (
          <>
            <nav className="tabs">
              <button className={filter === 'all' ? 'on' : ''} onClick={() => setFilter('all')}>
                All <span>{scoped?.length ?? 0}</span>
              </button>
              {CATEGORIES.map((c) => (
                <button key={c.id} className={filter === c.id ? 'on' : ''} onClick={() => setFilter(c.id)}>
                  {c.icon} {c.label} <span>{countsBy[c.id]}</span>
                </button>
              ))}
            </nav>

            <button className="btn primary block" onClick={() => setEditing('new')}>
              + New {filter === 'all' ? '' : categoryOf(filter).label.toLowerCase() + ' '}entry
              {city ? ` about ${city.name}` : ''}
            </button>

            {error && <p className="error">{error}</p>}

            <div className="entries">
              {entries === null && <p className="muted">Loading…</p>}
              {entries && shown.length === 0 && (
                <div className="empty">
                  <p>Nothing recorded {filter === 'all' ? `about ${city?.name ?? country}` : `in ${categoryOf(filter).label}`} yet.</p>
                  <p className="muted">
                    {city
                      ? 'What stood out about this city: streets, food, people, the way they talk?'
                      : 'Write what you learned about its cities, culture, nation and language.'}
                  </p>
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
                    <small className="muted">Updated {new Date(e.updated_at.replace(' ', 'T') + 'Z').toLocaleString()}</small>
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
      </div>
    </section>
  );
}

function VisitToggle({ been, label, detail, locked, onChange }) {
  return (
    <div className={been ? 'visit been' : 'visit'}>
      <FlagIcon size={26} dim={!been} />
      <div>
        <b>{been ? 'Been here' : 'Not visited yet'}</b>
        <small className="muted">
          {detail || (been ? `You've been to ${label}.` : `Plant a flag once you've been to ${label}.`)}
        </small>
      </div>
      {!locked && (
        <button className={been ? 'btn ghost' : 'btn primary'} onClick={() => onChange(!been)}>
          {been ? 'Remove flag' : 'Plant flag'}
        </button>
      )}
    </div>
  );
}
