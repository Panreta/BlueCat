import { useState } from 'react';
import SpotIcon from './SpotIcon.jsx';
import { api } from './api.js';
import { findCity } from './places.js';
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

function AddCityForm({ country, region: initialRegion, provinces, cities, requestPick, onCancel, onAdded }) {
  const [name, setName] = useState('');
  const [region, setRegion] = useState(initialRegion);
  const [point, setPoint] = useState(null);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const existing = findCity(cities, name);

  const save = async (e) => {
    e.preventDefault();
    if (existing) return onAdded(existing.name);
    if (!point) return setError('Pick where the city is on the globe first.');
    setSaving(true);
    try {
      await api.addPlace({ country, region, name: name.trim(), lat: point.lat, lng: point.lng });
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
        <p className="muted small">{existing.name} is already in the list. Saving opens it.</p>
      ) : (
        <div className="location">
          <span>📍</span>
          {point ? <code>{point.lat.toFixed(3)}, {point.lng.toFixed(3)}</code> : <span className="muted">Where is it?</span>}
          <button type="button" className="btn ghost" onClick={() => requestPick(setPoint)}>
            {point ? 'Move' : 'Pick on globe'}
          </button>
        </div>
      )}
      {error && <p className="error small">{error}</p>}
      <div className="actions">
        <button type="button" className="btn ghost" onClick={onCancel}>Cancel</button>
        <button className="btn primary" disabled={saving || !name.trim()}>{existing ? 'Open' : 'Add city'}</button>
      </div>
    </form>
  );
}
