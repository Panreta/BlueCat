import { useEffect, useMemo, useRef, useState } from 'react';
import Globe from 'react-globe.gl';
import { countries, centerOf, displayName, findCountry } from './geo.js';
import { categoryOf } from './api.js';
import { CITY_GUIDE, citiesFor, cityKey } from './places.js';
import { FLAG_SVG } from './flag.js';
import { allProvinceShapes, hasProvinceShapes, provinceInfo } from './provinces.js';

const useWindowSize = () => {
  const [size, setSize] = useState({ w: window.innerWidth, h: window.innerHeight });
  useEffect(() => {
    const onResize = () => setSize({ w: window.innerWidth, h: window.innerHeight });
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);
  return size;
};


export default function GlobeView({
  counts, pins, places, visits, visited, selected, selectedCity, selectedProvince, picking, flyTo,
  onCountryClick, onCityClick, onProvinceClick, onPick, onPinClick,
}) {
  const globeRef = useRef();
  const [hovered, setHovered] = useState(null);
  // Camera altitude, rounded so rotation doesn't re-render; labels are sized in degrees, so they scale with it.
  const [altitude, setAltitude] = useState(2.5);
  const { w, h } = useWindowSize();

  // Flag elements are DOM nodes owned by the globe; route clicks through a ref so they see fresh props.
  const clickRef = useRef();
  clickRef.current = { picking, onPick, onCityClick, onCountryClick };
  const htmlEls = useRef(new Map());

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
    const known = new Set([...Object.keys(CITY_GUIDE), ...pins.map((p) => p.country), ...places.map((p) => p.country)]);
    for (const country of known) {
      for (const c of citiesFor(country, { pins, places })) {
        if (c.lat != null && visits.has(cityKey(country, c.name))) {
          out.push({ key: cityKey(country, c.name), lat: c.lat, lng: c.lng, label: c.name, country, city: c.name });
          withCityFlags.add(country);
        }
      }
    }
    for (const country of visited) {
      const feat = findCountry(country);
      if (feat && !withCityFlags.has(country)) {
        out.push({ key: `country:${country}`, ...centerOf(feat), label: displayName(country), country });
      }
    }
    return out;
  }, [pins, places, visits, visited]);

  // City dots + names for the open country.
  const labelScale = Math.min(0.9, Math.max(0.06, altitude * 0.5));
  const labels = useMemo(() => {
    if (!selected) return [];
    const list = citiesFor(selected, { pins, places })
      .filter((c) => c.lat != null)
      .map((c) => ({ ...c, country: selected, been: visits.has(cityKey(selected, c.name)) }));
    // Declutter: name the selected, visited, then biggest cities first; skip names too close to one already shown.
    const rank = (c) => (c.name === selectedCity ? 1e9 : 0) + (c.been ? 1e6 : 0) + (c.pop ?? 0);
    const minDist = labelScale * 2.6;
    const named = [];
    for (const c of [...list].sort((a, b) => rank(b) - rank(a))) {
      const k = Math.cos((c.lat * Math.PI) / 180);
      const crowded = named.some((o) => Math.hypot(o.lat - c.lat, (o.lng - c.lng) * k) < minDist);
      const shown = !crowded || c.name === selectedCity;
      // Names the 3D font can't draw (e.g. Chinese) get an HTML label instead.
      const ascii = asciiLabel(c.name).trim();
      c.text = shown ? ascii : '';
      c.htmlText = shown && !ascii ? c.name : '';
      if (shown) named.push(c);
    }
    return list;
  }, [selected, selectedCity, pins, places, visits, labelScale]);

  const htmlElement = (d) => (d.kind === 'label' ? cityLabelElement(d) : flagElement(d));

  const cityLabelElement = (d) => {
    let el = htmlEls.current.get(d.key);
    if (!el) {
      el = document.createElement('div');
      el.className = 'globe-city';
      el.innerHTML = '<span></span>';
      el.addEventListener('click', (e) => {
        e.stopPropagation();
        const { picking, onPick, onCityClick } = clickRef.current;
        const { lat, lng, country, name } = el.__data;
        if (picking) onPick({ lat, lng });
        else onCityClick(country, name);
      });
      htmlEls.current.set(d.key, el);
    }
    el.__data = d;
    el.title = d.name;
    el.classList.toggle('on', d.name === selectedCity);
    el.querySelector('span').textContent = d.htmlText;
    return el;
  };

  const flagElement = (d) => {
    let el = htmlEls.current.get(d.key);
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
      htmlEls.current.set(d.key, el);
    }
    el.__data = d;
    el.title = d.label;
    // Inside the open country the city labels already show names.
    el.querySelector('span').textContent = d.country === selected ? '' : d.label;
    return el;
  };

  // Province shapes sit just above their country and take the hovers and clicks inside it.
  const polygons = useMemo(() => [...countries, ...allProvinceShapes], []);

  // Countries light up on hover and when open, except ones drawn as provinces (China): there the province lights up.
  const capColor = (f) => {
    const name = f.properties.name;
    if (f.properties.province) {
      if (f.properties.country === selected && name === selectedProvince) return 'rgba(255, 196, 77, 0.35)';
      return f === hovered ? 'rgba(255, 255, 255, 0.3)' : 'rgba(255, 255, 255, 0.015)';
    }
    if (hasProvinceShapes(name)) return 'rgba(255, 255, 255, 0.04)';
    if (name === selected) return 'rgba(255, 196, 77, 0.3)';
    return f === hovered ? 'rgba(255, 255, 255, 0.35)' : 'rgba(255, 255, 255, 0.04)';
  };

  // A bright outline makes the lit area stand out even on pale desert, where the fill alone barely shows.
  const strokeColor = (f) => {
    const { name, province, country } = f.properties;
    const lit = province ? country === selected && name === selectedProvince : name === selected && !hasProvinceShapes(name);
    if (lit) return 'rgba(255, 210, 110, 0.95)';
    if (f === hovered && !(!province && hasProvinceShapes(name))) return 'rgba(255, 255, 255, 0.9)';
    if (!province) return 'rgba(200, 230, 255, 0.25)';
    return country === selected ? 'rgba(255, 236, 190, 0.55)' : 'rgba(255, 236, 190, 0.2)';
  };

  const htmlItems = useMemo(
    () => [...flags, ...labels.filter((c) => c.htmlText).map((c) => ({ ...c, kind: 'label', key: `label:${c.country}/${c.name}` }))],
    [flags, labels],
  );

  // Glowing ring around the chosen city.
  const rings = useMemo(() => labels.filter((c) => c.name === selectedCity), [labels, selectedCity]);

  const handleClick = (lat, lng, feat) => {
    if (picking) return onPick({ lat, lng });
    if (feat?.properties.province) onProvinceClick(feat.properties.country, feat.properties.name, { lat, lng });
    else if (feat) onCountryClick(feat.properties.name, { lat, lng });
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
        polygonsData={polygons}
        polygonCapColor={capColor}
        polygonSideColor={(f) => (f.properties.province ? 'rgba(0, 0, 0, 0)' : 'rgba(20, 40, 60, 0.4)')}
        polygonStrokeColor={strokeColor}
        polygonAltitude={(f) => {
          const name = f.properties.name;
          if (f.properties.province) return f === hovered || (f.properties.country === selected && name === selectedProvince) ? 0.011 : 0.009;
          if (name === selected) return 0.008;
          return f === hovered && !hasProvinceShapes(name) ? 0.02 : 0.006;
        }}
        polygonsTransitionDuration={250}
        polygonLabel={(f) => {
          const name = f.properties.name;
          if (f.properties.province) {
            const info = provinceInfo(f.properties.country, name);
            return `<div class="globe-tip"><b>${escapeHtml(name)}</b> ${escapeHtml(info?.local ?? '')}<br/>${escapeHtml(
              info ? `${info.type} · capital ${info.capital}` : '',
            )}</div>`;
          }
          if (name === selected) return '';
          const n = counts[name] || 0;
          const guide = CITY_GUIDE[name] ? ` · ${CITY_GUIDE[name].length} cities in guide` : '';
          return `<div class="globe-tip"><b>${escapeHtml(displayName(name))}</b>${visited.has(name) ? ' · been here' : ''}<br/>${
            n ? `${n} entr${n === 1 ? 'y' : 'ies'}` : 'No entries yet'
          }${guide}</div>`;
        }}
        onZoom={({ altitude: a }) => setAltitude(Math.round(a * 20) / 20)}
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
            [p.city, displayName(p.country)].filter(Boolean).join(', '),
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
        labelColor={(d) => (d.name === selectedCity ? '#ffc44d' : 'rgba(235, 240, 250, 0.88)')}
        labelResolution={3}
        labelLabel={(d) =>
          `<div class="globe-tip"><b>${escapeHtml(d.name)}</b>${d.local && d.local !== d.name ? ` · ${escapeHtml(d.local)}` : ''}<br/>${
            d.been ? 'Been here' : 'Not visited yet'
          }${d.region ? ` · ${escapeHtml(d.region)}` : ''}</div>`
        }
        onLabelClick={(d) => (picking ? onPick({ lat: d.lat, lng: d.lng }) : onCityClick(d.country, d.name))}
        ringsData={rings}
        ringLat="lat"
        ringLng="lng"
        ringAltitude={0.013}
        ringColor={() => (t) => `rgba(255, 196, 77, ${1 - t})`}
        ringMaxRadius={labelScale * 3}
        ringPropagationSpeed={labelScale * 3}
        ringRepeatPeriod={1100}
        htmlElementsData={htmlItems}
        htmlLat="lat"
        htmlLng="lng"
        htmlAltitude={0.015}
        htmlElement={htmlElement}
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
