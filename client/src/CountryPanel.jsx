import { useEffect, useRef, useState } from 'react';
import { api, CATEGORIES, categoryOf } from './api.js';
import EntryForm from './EntryForm.jsx';
import MediaGallery from './MediaGallery.jsx';
import SpotIcon from './SpotIcon.jsx';
import CitiesSection, { AddCityForm } from './CitiesSection.jsx';
import { provincesFor } from './provinces.js';
import { displayName } from './geo.js';
import { cityKey, cityMatches, citiesFor, countryKey, visitState } from './places.js';

export default function CountryPanel({
  country, city: cityName, pins, places, province, visits, clickPoint, focusEntryId,
  onSelectCity, onSelectProvince, onToggleVisit, onClose, onChanged, requestPick,
}) {
  const [entries, setEntries] = useState(null);
  const [filter, setFilter] = useState('all');
  const [editing, setEditing] = useState(null); // null | 'new' | entry
  const [editingCity, setEditingCity] = useState(false);
  const [error, setError] = useState('');
  const bodyRef = useRef();

  const load = () => api.entriesFor(country).then(setEntries).catch((e) => setError(e.message));
  useEffect(() => void load(), [country]);
  useEffect(() => {
    setEditing(null);
    setEditingCity(false);
  }, [cityName]);
  // Picking a province narrows the diary at the top of the panel; bring it into view.
  useEffect(() => {
    if (province) bodyRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
  }, [province]);

  useEffect(() => {
    if (!focusEntryId || !entries) return;
    setFilter('all');
    requestAnimationFrame(() =>
      bodyRef.current?.querySelector(`[data-id="${focusEntryId}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }),
    );
  }, [focusEntryId, entries]);

  const cities = citiesFor(country, { pins, places, entries: entries ?? [] });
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

  // A clicked province narrows the diary to notes about its cities.
  const provinceCities = !city && province ? cities.filter((c) => c.region === province) : null;
  const scoped = city
    ? entries?.filter((e) => cityMatches(city, e.city))
    : provinceCities
      ? entries?.filter((e) => provinceCities.some((c) => cityMatches(c, e.city)))
      : entries;
  const scopeName = city?.name ?? province ?? displayName(country);
  const countsBy = Object.fromEntries(CATEGORIES.map((c) => [c.id, 0]));
  scoped?.forEach((e) => countsBy[e.category]++);
  const shown = scoped?.filter((e) => filter === 'all' || e.category === filter) ?? [];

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
            <button className="crumb" onClick={() => onSelectCity(null)}>‹ {displayName(country)}</button>
          ) : (
            <small>Country</small>
          )}
          <h2>
            {city ? city.name : displayName(country)}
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
            label={displayName(country)}
            locked={vs.visitedCities.length > 0}
            detail={vs.visitedCities.length ? `${vs.visitedCities.length} of ${cities.length} cities` : ''}
            onChange={(on) => onToggleVisit(countryKey(country), on)}
          />
        )}

        {city?.about && <p className="about">{city.about}</p>}

        {city?.placeId && !editingCity && (
          <div className="city-actions">
            <button className="btn ghost small-btn" onClick={() => setEditingCity(true)}>Edit this city</button>
            <button
              className="btn ghost danger small-btn"
              onClick={async () => {
                if (!confirm(`Remove ${city.name} from your list? Your entries stay.`)) return;
                await api.removePlace(city.placeId);
                if (beenCity(city)) await onToggleVisit(cityKey(country, city.name), false);
                onChanged();
                onSelectCity(null);
              }}
            >
              Remove this city from my list
            </button>
          </div>
        )}
        {city?.placeId && editingCity && (
          <AddCityForm
            country={country}
            place={city}
            provinces={provincesFor(country)}
            cities={cities}
            requestPick={requestPick}
            onCancel={() => setEditingCity(false)}
            onAdded={async (name) => {
              setEditingCity(false);
              await load();
              await onChanged();
              onSelectCity(name);
            }}
          />
        )}


        {editing ? (
          form
        ) : (
          <>
            {provinceCities && (
              <p className="scope muted">
                Notes in <b>{province}</b> ·{' '}
                <button className="link" onClick={() => onSelectProvince(null)}>show all of {displayName(country)}</button>
              </p>
            )}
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
                  <p>Nothing recorded {filter === 'all' ? `about ${scopeName}` : `in ${categoryOf(filter).label}`} yet.</p>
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

        {!city && !editing && (
          <CitiesSection
            country={country}
            cities={cities}
            province={province}
            beenCity={beenCity}
            notesIn={notesIn}
            visitedCount={vs.visitedCities.length}
            onSelectCity={onSelectCity}
            onSelectProvince={onSelectProvince}
            requestPick={requestPick}
            onAdded={async (name) => {
              await onChanged();
              onSelectCity(name);
            }}
          />
        )}
      </div>
    </section>
  );
}

function VisitToggle({ been, label, detail, locked, onChange }) {
  return (
    <div className={been ? 'visit been' : 'visit'}>
      <SpotIcon size={18} dim={!been} />
      <div>
        <b>{been ? 'Been here' : 'Not visited yet'}</b>
        <small className="muted">
          {detail || (been ? `You've been to ${label}.` : `Light it up once you've been to ${label}.`)}
        </small>
      </div>
      {!locked && (
        <button className={been ? 'btn ghost' : 'btn primary'} onClick={() => onChange(!been)}>
          {been ? 'Unmark' : "I've been here"}
        </button>
      )}
    </div>
  );
}
