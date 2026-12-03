import { useEffect, useMemo, useRef, useState } from 'react';
import Globe from 'react-globe.gl';
import { countries } from './geo.js';
import { categoryOf } from './api.js';

const useWindowSize = () => {
  const [size, setSize] = useState({ w: window.innerWidth, h: window.innerHeight });
  useEffect(() => {
    const onResize = () => setSize({ w: window.innerWidth, h: window.innerHeight });
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);
  return size;
};

export default function GlobeView({ counts, pins, selected, picking, flyTo, onCountryClick, onPick, onPinClick }) {
  const globeRef = useRef();
  const [hovered, setHovered] = useState(null);
  const { w, h } = useWindowSize();
  const maxCount = useMemo(() => Math.max(1, ...Object.values(counts)), [counts]);

  useEffect(() => {
    const controls = globeRef.current?.controls();
    if (!controls) return;
    controls.autoRotate = !selected;
    controls.autoRotateSpeed = 0.35;
  }, [selected]);

  useEffect(() => {
    if (flyTo) globeRef.current?.pointOfView({ ...flyTo, altitude: flyTo.altitude ?? 1.7 }, 1200);
  }, [flyTo]);

  const capColor = (f) => {
    const name = f.properties.name;
    if (name === selected) return 'rgba(255, 196, 77, 0.85)';
    const n = counts[name] || 0;
    if (f === hovered) return n ? 'rgba(90, 230, 210, 0.9)' : 'rgba(255, 255, 255, 0.35)';
    if (!n) return 'rgba(255, 255, 255, 0.04)';
    const t = 0.35 + 0.5 * (n / maxCount);
    return `rgba(56, 205, 185, ${t})`;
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
        polygonAltitude={(f) =>
          f.properties.name === selected ? 0.05 : f === hovered ? 0.025 : counts[f.properties.name] ? 0.012 : 0.006
        }
        polygonsTransitionDuration={250}
        polygonLabel={(f) => {
          const n = counts[f.properties.name] || 0;
          return `<div class="globe-tip"><b>${f.properties.name}</b><br/>${
            n ? `${n} entr${n === 1 ? 'y' : 'ies'}` : 'No entries yet · click to add'
          }</div>`;
        }}
        onPolygonHover={setHovered}
        onPolygonClick={(f, _e, { lat, lng }) => handleClick(lat, lng, f)}
        onGlobeClick={({ lat, lng }) => picking && onPick({ lat, lng })}
        pointsData={pins}
        pointLat="lat"
        pointLng="lng"
        pointColor={() => '#ff4d8d'}
        pointAltitude={0.07}
        pointRadius={0.35}
        pointsMerge={false}
        pointLabel={(p) =>
          `<div class="globe-tip">${categoryOf(p.category).icon} <b>${escapeHtml(p.title)}</b><br/>${escapeHtml(
            [p.city, p.country].filter(Boolean).join(', '),
          )}</div>`
        }
        onPointClick={(p) => (picking ? onPick({ lat: p.lat, lng: p.lng }) : onPinClick(p))}
      />
    </div>
  );
}

function escapeHtml(s = '') {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
}
