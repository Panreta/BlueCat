import { useCallback, useEffect, useMemo, useState } from 'react';
import GlobeView from './GlobeView.jsx';
import CountryPanel from './CountryPanel.jsx';
import Sidebar from './Sidebar.jsx';
import { api } from './api.js';
import { centerOf, findCountry } from './geo.js';

export default function App() {
  const [summary, setSummary] = useState({ countries: [], pins: [] });
  const [selected, setSelected] = useState(null);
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

  const openCountry = (name, point, entryId = null) => {
    const feat = findCountry(name);
    const center = point ?? (feat ? centerOf(feat) : null);
    setSelected(name);
    setClickPoint(point ?? null);
    setFocusEntryId(entryId);
    if (center) setFlyTo({ ...center });
  };

  return (
    <div className="app">
      <GlobeView
        counts={counts}
        pins={summary.pins}
        selected={selected}
        picking={!!pickHandler}
        flyTo={flyTo}
        onCountryClick={(name, point) => openCountry(name, point)}
        onPick={(point) => {
          pickHandler?.(point);
          setPickHandler(null);
        }}
        onPinClick={(p) => openCountry(p.country, { lat: p.lat, lng: p.lng }, p.id)}
      />

      <Sidebar
        summary={summary}
        onOpen={(name, entryId) => openCountry(name, null, entryId)}
        onImported={refresh}
      />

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
          clickPoint={clickPoint}
          focusEntryId={focusEntryId}
          onClose={() => {
            setSelected(null);
            setPickHandler(null);
          }}
          onChanged={refresh}
          requestPick={(cb) => setPickHandler(() => cb)}
        />
      )}
    </div>
  );
}
