import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import GlobeView from './GlobeView.jsx';
import CountryPanel from './CountryPanel.jsx';
import Sidebar from './Sidebar.jsx';
import SpotIcon from './SpotIcon.jsx';
import { api } from './api.js';
import { altitudeFor, centerOf, findCountry } from './geo.js';
import { citiesFor, visitedCountries } from './places.js';
import { provinceShapesFor } from './provinces.js';

export default function App() {
  const [summary, setSummary] = useState({ countries: [], pins: [], cityCounts: [], visits: [], places: [] });
  const [selected, setSelected] = useState(null);
  const [selectedCity, setSelectedCity] = useState(null);
  const [selectedProvince, setSelectedProvince] = useState(null);
  const [clickPoint, setClickPoint] = useState(null);
  const [flyTo, setFlyTo] = useState(null);
  const [focusEntryId, setFocusEntryId] = useState(null);
  // When non-null, the form is waiting for a location pick; this is the callback.
  const [pickHandler, setPickHandler] = useState(null);

  // Ref mirror so handlers that run right after a refresh (e.g. opening a just-added city) see fresh data.
  const summaryRef = useRef(summary);
  const refresh = useCallback(
    () =>
      api
        .summary()
        .then((s) => {
          summaryRef.current = s;
          setSummary(s);
        })
        .catch(console.error),
    [],
  );
  useEffect(() => void refresh(), [refresh]);

  const counts = useMemo(
    () => Object.fromEntries(summary.countries.map((c) => [c.country, c.count])),
    [summary.countries],
  );
  const visits = useMemo(() => new Set(summary.visits ?? []), [summary.visits]);
  const visited = useMemo(() => visitedCountries(visits), [visits]);

  const toggleVisit = async (key, on) => {
    // Optimistic update so the spot lights up instantly.
    setSummary((s) => ({ ...s, visits: on ? [...s.visits, key] : s.visits.filter((k) => k !== key) }));
    try {
      await api.setVisited(key, on);
    } finally {
      refresh();
    }
  };

  const closePanel = () => {
    setSelected(null);
    setSelectedCity(null);
    setSelectedProvince(null);
    setPickHandler(null);
  };

  // Esc closes the open country panel (unless you're typing in it).
  useEffect(() => {
    const onKey = (e) => {
      if (e.key !== 'Escape' || e.target.closest?.('input, textarea, select')) return;
      closePanel();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const openCountry = (name, point, entryId = null) => {
    const feat = findCountry(name);
    const center = point ?? (feat ? centerOf(feat) : null);
    if (name !== selected) setSelectedProvince(null);
    setSelected(name);
    setSelectedCity(null);
    setClickPoint(point ?? null);
    setFocusEntryId(entryId);
    if (center) setFlyTo({ ...center, altitude: feat ? altitudeFor(feat) : 1.7 });
  };

  const openCity = (country, cityName) => {
    const { pins, places } = summaryRef.current;
    const city = citiesFor(country, { pins, places }).find((c) => c.name === cityName);
    if (country !== selected) setFocusEntryId(null);
    setSelected(country);
    setSelectedCity(cityName);
    if (city?.region) setSelectedProvince(city.region);
    if (city?.lat != null) {
      setClickPoint({ lat: city.lat, lng: city.lng });
      setFlyTo({ lat: city.lat, lng: city.lng, altitude: 0.45 });
    }
  };

  // Expand a province in the panel and fly to it (null collapses).
  const openProvince = (name, point, country = selected) => {
    if (country !== selected) openCountry(country, point);
    setSelectedProvince(name);
    setSelectedCity(null);
    if (!name) return;
    const shape = provinceShapesFor(country).find((f) => f.properties.name === name);
    const center = point ?? (shape ? centerOf(shape) : null);
    if (center) setFlyTo({ ...center, altitude: shape ? Math.min(altitudeFor(shape) * 1.6, 1.2) : 0.6 });
  };

  return (
    <div className="app">
      <GlobeView
        counts={counts}
        pins={summary.pins}
        cityCounts={summary.cityCounts ?? []}
        places={summary.places}
        visits={visits}
        visited={visited}
        selected={selected}
        onProvinceClick={(country, name, point) => openProvince(name, point, country)}
        selectedCity={selectedCity}
        selectedProvince={selectedProvince}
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
        <span><SpotIcon size={9} /> Been there</span>
        <span><i className="swatch city" /> City</span>
        <span><i className="swatch glow" /> Notes (brighter = more)</span>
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
          places={summary.places}
          province={selectedProvince}
          onSelectProvince={openProvince}
          visits={visits}
          clickPoint={clickPoint}
          focusEntryId={focusEntryId}
          onSelectCity={(name) => (name ? openCity(selected, name) : openCountry(selected, null))}
          onToggleVisit={toggleVisit}
          onClose={closePanel}
          onChanged={refresh}
          requestPick={(cb) => setPickHandler(() => cb)}
        />
      )}
    </div>
  );
}
