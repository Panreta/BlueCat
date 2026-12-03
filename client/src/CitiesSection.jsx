import { useState } from 'react';
import SpotIcon from './SpotIcon.jsx';
import { api } from './api.js';
import { findCity } from './places.js';
import { parseCoord } from './geo.js';
import { provincesFor } from './provinces.js';

// City list for a country: grouped by province where we know them, flat otherwise.
export default function CitiesSection({
  country, cities, province, beenCity, notesIn, visitedCount, onSelectCity, onSelectProvince, onAdded, requestPick,
}) {
  const [filter, setFilter] = useState('all');
  const [adding, setAdding] = useState(null); // null | { region }
  const provinces = provincesFor(country);
  const keep = (c) => filter === 'all' || (filter === 'been') === beenCity(c);

  const chip = (c) => {
    const n = notesIn(c);
    return (
      <button key={c.name} className="city" onClick={() => onSelectCity(c.name)} title={c.about ?? c.name}>
        {beenCity(c) ? <SpotIcon size={9} /> : <i className="ring" />}
        <span className="name">{c.name}</span>
        {n > 0 && <span className="n">{n}</span>}
      </button>
    );
  };

  const addForm = (region) =>
    adding && adding.region === region ? (
      <AddCityForm
        country={country}
        region={region}
        provinces={provinces}
        cities={cities}
        requestPick={requestPick}
        onCancel={() => setAdding(null)}
        onAdded={(name) => {
          setAdding(null);
          onAdded(name);
        }}
      />
    ) : (
      <button className="add-city" onClick={() => setAdding({ region })}>
        + Add a city{region ? ` in ${region}` : ''}
      </button>
    );

  return (
    <section className="cities">
      <div className="section-head">
        <h4>
          {provinces.length ? `${provinces[0].type === 'State' ? 'States' : 'Provinces'} & cities` : 'Cities'}{' '}
          <span className="muted">{visitedCount}/{cities.length} cities visited</span>
        </h4>
        <div className="seg">
          {[['all', 'All'], ['been', 'Been'], ['not', 'Not yet']].map(([id, label]) => (
            <button key={id} className={filter === id ? 'on' : ''} onClick={() => setFilter(id)}>{label}</button>
          ))}
        </div>
      </div>

      {provinces.length ? (
        <div className="provinces">
          {provinces.map((p) => {
            const inProv = cities.filter((c) => c.region === p.name);
            const shown = inProv.filter(keep);
            if (filter !== 'all' && shown.length === 0) return null;
            const open = province === p.name;
            const been = inProv.filter(beenCity).length;
            return (
              <div key={p.name} className={open ? 'prov open' : 'prov'}>
                <button className="prov-head" onClick={() => onSelectProvince(open ? null : p.name)}>
                  <span className="caret">{open ? '▾' : '▸'}</span>
                  <b>{p.name}</b>
                  <span className="local">{p.local}</span>
                  {been > 0 && <SpotIcon size={9} />}
                  <span className="muted count">
                    {inProv.length} {inProv.length === 1 ? 'city' : 'cities'}
                  </span>
                </button>
                {open && (
                  <div className="prov-body">
                    <p className="prov-about">
                      <span className="muted">{p.type} · capital {p.capital}.</span> {p.about}
                    </p>
                    <div className="city-grid">{shown.map(chip)}</div>
                    {addForm(p.name)}
                  </div>
                )}
              </div>
            );
          })}
          {cities.some((c) => !provinces.some((p) => p.name === c.region)) && (
            <div className="prov open">
              <div className="prov-head static"><b>Other places</b></div>
              <div className="prov-body">
                <div className="city-grid">
                  {cities.filter((c) => !provinces.some((p) => p.name === c.region)).filter(keep).map(chip)}
                </div>
              </div>
            </div>
          )}
        </div>
      ) : (
        <>
          <div className="city-grid">
            {cities.filter(keep).map(chip)}
            {cities.filter(keep).length === 0 && <p className="muted small">None here yet.</p>}
          </div>
          {addForm('')}
        </>
      )}
    </section>
  );
}

// Add a city of your own, or edit one (pass `place`: the city as listed, with its placeId).
export function AddCityForm({ country, region: initialRegion, place, provinces, cities, requestPick, onCancel, onAdded }) {
  const [name, setName] = useState(place?.name ?? '');
  const [region, setRegion] = useState(place ? place.region ?? '' : initialRegion);
  const [point, setPoint] = useState(place ? { lat: place.lat, lng: place.lng } : null);
  const [latText, setLatText] = useState(place ? String(+place.lat.toFixed(4)) : '');
  const [lngText, setLngText] = useState(place ? String(+place.lng.toFixed(4)) : '');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const found = findCity(cities, name);
  const existing = found && found.placeId !== place?.placeId ? found : null;

  // Typed coordinates and a pick on the globe both set the point; a pick also fills in the boxes.
  const typed = (lat, lng) => {
    setLatText(lat);
    setLngText(lng);
    const a = parseCoord(lat, 'lat');
    const b = parseCoord(lng, 'lng');
    setPoint(a != null && b != null ? { lat: a, lng: b } : null);
  };
  const picked = (p) => typed(p.lat.toFixed(4), p.lng.toFixed(4));
  const badLat = latText.trim() && parseCoord(latText, 'lat') == null;
  const badLng = lngText.trim() && parseCoord(lngText, 'lng') == null;

  const save = async (e) => {
    e.preventDefault();
    if (existing) return place ? setError(`${existing.name} is already in the list.`) : onAdded(existing.name);
    if (!point) return setError('Pick where the city is on the globe, or type its latitude and longitude.');
    setSaving(true);
    try {
      const fields = { country, region, name: name.trim(), lat: point.lat, lng: point.lng };
      await (place ? api.updatePlace(place.placeId, fields) : api.addPlace(fields));
      onAdded(name.trim());
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  };

  return (
    <form className="add-city-form" onSubmit={save}>
      <input required autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder="City name, e.g. Zunyi" />
      {provinces.length > 0 ? (
        <select value={region} onChange={(e) => setRegion(e.target.value)}>
          <option value="">Province…</option>
          {provinces.map((p) => <option key={p.name} value={p.name}>{p.name} {p.local}</option>)}
        </select>
      ) : (
        <input value={region} onChange={(e) => setRegion(e.target.value)} placeholder="State / region (optional)" />
      )}
      {existing ? (
        <p className="muted small">{existing.name} is already in the list.{place ? ' Choose another name.' : ' Saving opens it.'}</p>
      ) : (
        <>
          <div className="location">
            <span>📍</span>
            {point ? <code>{point.lat.toFixed(3)}, {point.lng.toFixed(3)}</code> : <span className="muted">Where is it?</span>}
            <button type="button" className="btn ghost" onClick={() => requestPick(picked)}>
              {point ? 'Move' : 'Pick on globe'}
            </button>
          </div>
          <div className="coords">
            <label>
              Latitude
              <input className={badLat ? 'bad' : ''} value={latText} onChange={(e) => typed(e.target.value, lngText)} placeholder="34.69 or 47°9′S" />
            </label>
            <label>
              Longitude
              <input className={badLng ? 'bad' : ''} value={lngText} onChange={(e) => typed(latText, e.target.value)} placeholder="135.50 or 126°43′W" />
            </label>
          </div>
          {(badLat || badLng) && <p className="error small">Latitude goes from -90 to 90 (N/S), longitude from -180 to 180 (E/W).</p>}
        </>
      )}
      {error && <p className="error small">{error}</p>}
      <div className="actions">
        <button type="button" className="btn ghost" onClick={onCancel}>Cancel</button>
        <button className="btn primary" disabled={saving || !name.trim()}>{place ? 'Save' : existing ? 'Open' : 'Add city'}</button>
      </div>
    </form>
  );
}
