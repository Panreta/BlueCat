import { useCallback, useEffect, useMemo, useState } from 'react';
import GlobeView from './GlobeView.jsx';
import CountryPanel from './CountryPanel.jsx';
import Sidebar from './Sidebar.jsx';
import FlagIcon from './FlagIcon.jsx';
import { api } from './api.js';
import { altitudeFor, centerOf, findCountry } from './geo.js';
import { citiesFor, visitedCountries } from './places.js';

export default function App() {
  const [summary, setSummary] = useState({ countries: [], pins: [], visits: [] });
  const [selected, setSelected] = useState(null);
  const [selectedCity, setSelectedCity] = useState(null);
  const [clickPoint, setClickPoint] = useState(null);
  const [flyTo, setFlyTo] = useState(null);
  const [focusEntryId, setFocusEntryId] = useState(null);
  // When non-null, the form is waiting for a location pick; this is the callback.
  const [pickHandler, setPickHandler] = useState(null);

  const refresh = useCallback(() => api.summary().then(setSummary).catch(console.error), []);
  useEffect(() => void refresh(), [refresh]);

  const counts = useMemo(
    () => Object.fromEntries(summary.countries.map((c) => [c.country, c.count])),
    [summary.countries],
  );
  const visits = useMemo(() => new Set(summary.visits ?? []), [summary.visits]);
  const visited = useMemo(() => visitedCountries(visits), [visits]);

  const toggleVisit = async (key, on) => {
    // Optimistic update so the flag appears instantly.
    setSummary((s) => ({ ...s, visits: on ? [...s.visits, key] : s.visits.filter((k) => k !== key) }));
    try {
      await api.setVisited(key, on);
    } finally {
      refresh();
    }
  };

  const openCountry = (name, point, entryId = null) => {
    const feat = findCountry(name);
    const center = point ?? (feat ? centerOf(feat) : null);
    setSelected(name);
    setSelectedCity(null);
    setClickPoint(point ?? null);
    setFocusEntryId(entryId);
    if (center) setFlyTo({ ...center, altitude: feat ? altitudeFor(feat) : 1.7 });
  };

  const openCity = (country, cityName) => {
    const city = citiesFor(country, { pins: summary.pins }).find((c) => c.name === cityName);
    if (country !== selected) setFocusEntryId(null);
    setSelected(country);
    setSelectedCity(cityName);
    if (city?.lat != null) {
      setClickPoint({ lat: city.lat, lng: city.lng });
      setFlyTo({ lat: city.lat, lng: city.lng, altitude: 0.45 });
    }
  };

  return (
    <div className="app">
      <GlobeView
        counts={counts}
        pins={summary.pins}
        visits={visits}
        visited={visited}
        selected={selected}
        selectedCity={selectedCity}
        picking={!!pickHandler}
        flyTo={flyTo}
        onCountryClick={(name, point) => openCountry(name, point)}
        onCityClick={openCity}
        onPick={(point) => {
          pickHandler?.(point);
          setPickHandler(null);
        }}
        onPinClick={(p) => openCountry(p.country, { lat: p.lat, lng: p.lng }, p.id)}
      />

      <Sidebar
        summary={summary}
        visits={visits}
        visited={visited}
        onOpen={(name, entryId) => openCountry(name, null, entryId)}
        onImported={refresh}
      />

      <div className="legend">
        <span><FlagIcon size={14} /> Been there</span>
        <span><i className="swatch visited" /> Visited country</span>
        <span><i className="swatch notes" /> Notes only</span>
        <span><i className="swatch city" /> City not yet visited</span>
      </div>

      {pickHandler && (
        <div className="pick-banner">
          Click anywhere on the globe to set the location
          <button className="btn ghost" onClick={() => setPickHandler(null)}>Cancel</button>
        </div>
      )}

      {selected && (
        <CountryPanel
          key={selected}
          country={selected}
          city={selectedCity}
          pins={summary.pins}
          visits={visits}
          clickPoint={clickPoint}
          focusEntryId={focusEntryId}
          onSelectCity={(name) => (name ? openCity(selected, name) : openCountry(selected, null))}
          onToggleVisit={toggleVisit}
          onClose={() => {
            setSelected(null);
            setSelectedCity(null);
            setPickHandler(null);
          }}
          onChanged={refresh}
          requestPick={(cb) => setPickHandler(() => cb)}
        />
      )}
    </div>
  );
}
