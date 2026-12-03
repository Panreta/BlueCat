import { useEffect, useMemo, useRef, useState } from 'react';
import Globe from 'react-globe.gl';
import { countries, centerOf, findCountry } from './geo.js';
import { categoryOf } from './api.js';
import { CITY_GUIDE, citiesFor, cityKey } from './places.js';
import { FLAG_SVG } from './flag.js';

const useWindowSize = () => {
  const [size, setSize] = useState({ w: window.innerWidth, h: window.innerHeight });
  useEffect(() => {
    const onResize = () => setSize({ w: window.innerWidth, h: window.innerHeight });
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);
  return size;
};

// City label scale per country size (labels are sized in degrees).
const LABEL_SCALE = { China: 0.85, 'United States of America': 0.85, Germany: 0.24, 'United Kingdom': 0.26 };

export default function GlobeView({
  counts, pins, visits, visited, selected, selectedCity, picking, flyTo,
  onCountryClick, onCityClick, onPick, onPinClick,
}) {
  const globeRef = useRef();
  const [hovered, setHovered] = useState(null);
  const { w, h } = useWindowSize();
  const maxCount = useMemo(() => Math.max(1, ...Object.values(counts)), [counts]);

  // Flag elements are DOM nodes owned by the globe; route clicks through a ref so they see fresh props.
  const clickRef = useRef();
  clickRef.current = { picking, onPick, onCityClick, onCountryClick };
  const flagEls = useRef(new Map());

  useEffect(() => {
    const controls = globeRef.current?.controls();
    if (!controls) return;
    controls.autoRotate = !selected;
    controls.autoRotateSpeed = 0.35;
  }, [selected]);

  useEffect(() => {
    if (flyTo) globeRef.current?.pointOfView({ ...flyTo, altitude: flyTo.altitude ?? 1.7 }, 1200);
  }, [flyTo]);

  // A flag on every visited city, plus one at the centre of visited countries with no visited city.
  const flags = useMemo(() => {
    const out = [];
    const withCityFlags = new Set();
    const known = new Set([...Object.keys(CITY_GUIDE), ...pins.map((p) => p.country)]);
    for (const country of known) {
      for (const c of citiesFor(country, { pins })) {
        if (c.lat != null && visits.has(cityKey(country, c.name))) {
          out.push({ key: cityKey(country, c.name), lat: c.lat, lng: c.lng, label: c.name, country, city: c.name });
          withCityFlags.add(country);
        }
      }
    }
    for (const country of visited) {
      const feat = findCountry(country);
      if (feat && !withCityFlags.has(country)) {
        out.push({ key: `country:${country}`, ...centerOf(feat), label: country, country });
      }
    }
    return out;
  }, [pins, visits, visited]);

  // City dots + names for the open country.
  const labelScale = LABEL_SCALE[selected] ?? 0.3;
  const labels = useMemo(() => {
    if (!selected) return [];
    const list = citiesFor(selected, { pins })
      .filter((c) => c.lat != null)
      .map((c) => ({ ...c, country: selected, been: visits.has(cityKey(selected, c.name)) }));
    // Declutter: name the selected, visited, then biggest cities first; skip names too close to one already shown.
    const rank = (c) => (c.name === selectedCity ? 1e9 : 0) + (c.been ? 1e6 : 0) + (c.pop ?? 0);
    const minDist = labelScale * 2.6;
    const named = [];
    for (const c of [...list].sort((a, b) => rank(b) - rank(a))) {
      const k = Math.cos((c.lat * Math.PI) / 180);
      const crowded = named.some((o) => Math.hypot(o.lat - c.lat, (o.lng - c.lng) * k) < minDist);
      c.text = crowded && c.name !== selectedCity ? '' : asciiLabel(c.name);
      if (c.text) named.push(c);
    }
    return list;
  }, [selected, selectedCity, pins, visits, labelScale]);

  const flagElement = (d) => {
    let el = flagEls.current.get(d.key);
    if (!el) {
      el = document.createElement('div');
      el.className = 'globe-flag';
      el.innerHTML = `${FLAG_SVG}<span></span>`;
      el.addEventListener('click', (e) => {
        e.stopPropagation();
        const { picking, onPick, onCityClick, onCountryClick } = clickRef.current;
        const { lat, lng, country, city } = el.__data;
        if (picking) onPick({ lat, lng });
        else if (city) onCityClick(country, city);
        else onCountryClick(country, null);
      });
      flagEls.current.set(d.key, el);
    }
    el.__data = d;
    el.title = d.label;
    // Inside the open country the city labels already show names.
    el.querySelector('span').textContent = d.country === selected ? '' : d.label;
    return el;
  };

  const capColor = (f) => {
    const name = f.properties.name;
    if (name === selected) return 'rgba(255, 196, 77, 0.22)';
    const n = counts[name] || 0;
    const been = visited.has(name);
    if (f === hovered) return been ? 'rgba(90, 230, 210, 0.9)' : n ? 'rgba(170, 150, 255, 0.8)' : 'rgba(255, 255, 255, 0.35)';
    if (been) return `rgba(56, 205, 185, ${0.4 + 0.3 * (n / maxCount)})`;
    if (n) return 'rgba(150, 130, 255, 0.45)';
    return 'rgba(255, 255, 255, 0.04)';
  };

  const handleClick = (lat, lng, feat) => {
    if (picking) return onPick({ lat, lng });
    if (feat) onCountryClick(feat.properties.name, { lat, lng });
  };

  return (
    <div className={['globe', picking && 'picking', selected && 'shifted'].filter(Boolean).join(' ')}>
      <Globe
        ref={globeRef}
        width={w}
        height={h}
        globeImageUrl={`${import.meta.env.BASE_URL}textures/earth-blue-marble.jpg`}
        bumpImageUrl={`${import.meta.env.BASE_URL}textures/earth-topology.png`}
        backgroundImageUrl={`${import.meta.env.BASE_URL}textures/night-sky.png`}
        atmosphereColor="#7ad7ff"
        atmosphereAltitude={0.18}
        polygonsData={countries}
        polygonCapColor={capColor}
        polygonSideColor={() => 'rgba(20, 40, 60, 0.4)'}
        polygonStrokeColor={() => 'rgba(200, 230, 255, 0.25)'}
        polygonAltitude={(f) => {
          const name = f.properties.name;
          if (name === selected) return 0.008;
          if (f === hovered) return 0.02;
          return counts[name] || visited.has(name) ? 0.01 : 0.006;
        }}
        polygonsTransitionDuration={250}
        polygonLabel={(f) => {
          const name = f.properties.name;
          if (name === selected) return '';
          const n = counts[name] || 0;
          const guide = CITY_GUIDE[name] ? ` · ${CITY_GUIDE[name].length} cities in guide` : '';
          return `<div class="globe-tip"><b>${escapeHtml(name)}</b>${visited.has(name) ? ' · been here' : ''}<br/>${
            n ? `${n} entr${n === 1 ? 'y' : 'ies'}` : 'No entries yet'
          }${guide}</div>`;
        }}
        onPolygonHover={setHovered}
        onPolygonClick={(f, _e, { lat, lng }) => handleClick(lat, lng, f)}
        onGlobeClick={({ lat, lng }) => picking && onPick({ lat, lng })}
        pointsData={pins}
        pointLat="lat"
        pointLng="lng"
        pointColor={() => '#ff4d8d'}
        pointAltitude={0.02}
        pointRadius={selected ? 0.08 : 0.18}
        pointsMerge={false}
        pointLabel={(p) =>
          `<div class="globe-tip">${categoryOf(p.category).icon} <b>${escapeHtml(p.title)}</b><br/>${escapeHtml(
            [p.city, p.country].filter(Boolean).join(', '),
          )}</div>`
        }
        onPointClick={(p) => (picking ? onPick({ lat: p.lat, lng: p.lng }) : onPinClick(p))}
        labelsData={labels}
        labelLat="lat"
        labelLng="lng"
        labelText="text"
        labelAltitude={0.012}
        labelSize={(d) => labelScale * (d.name === selectedCity ? 1.4 : d.pop >= 5 ? 1.1 : 0.85)}
        labelDotRadius={(d) => labelScale * (d.name === selectedCity ? 0.5 : 0.3)}
        labelColor={(d) => (d.name === selectedCity ? '#ffc44d' : d.been ? '#5ee6d2' : 'rgba(235, 240, 250, 0.85)')}
        labelResolution={3}
        labelLabel={(d) =>
          `<div class="globe-tip"><b>${escapeHtml(d.name)}</b>${d.local && d.local !== d.name ? ` · ${escapeHtml(d.local)}` : ''}<br/>${
            d.been ? 'Been here' : 'Not visited yet'
          }${d.region ? ` · ${escapeHtml(d.region)}` : ''}</div>`
        }
        onLabelClick={(d) => (picking ? onPick({ lat: d.lat, lng: d.lng }) : onCityClick(d.country, d.name))}
        htmlElementsData={flags}
        htmlLat="lat"
        htmlLng="lng"
        htmlAltitude={0.015}
        htmlElement={flagElement}
        htmlElementVisibilityModifier={(el, visible) => {
          el.style.opacity = visible ? 1 : 0;
          el.style.pointerEvents = visible ? 'auto' : 'none';
        }}
      />
    </div>
  );
}

// The globe's 3D label font only covers ASCII, so fold accents (Düsseldorf -> Dusseldorf).
const asciiLabel = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\x20-\x7e]/g, '');

function escapeHtml(s = '') {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
}
