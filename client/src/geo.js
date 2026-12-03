import { feature } from 'topojson-client';
import world from 'world-atlas/countries-110m.json';

export const countries = feature(world, world.objects.countries).features.filter(
  (f) => f.properties.name !== 'Antarctica',
);

// Rough visual center: mean of the largest polygon's outer ring.
export function centerOf(feat) {
  const g = feat.geometry;
  const polys = g.type === 'Polygon' ? [g.coordinates] : g.coordinates;
  const ring = polys.reduce((a, b) => (b[0].length > a[0].length ? b : a))[0];
  const [lng, lat] = ring.reduce(([x, y], [px, py]) => [x + px, y + py], [0, 0]).map((s) => s / ring.length);
  return { lat, lng };
}

// Names shown to the user where they differ from the map data's name (which stays the storage key).
const DISPLAY_NAMES = { China: 'China mainland' };
export const displayName = (country) => DISPLAY_NAMES[country] ?? country;

export const findCountry = (name) => countries.find((f) => f.properties.name === name);

// Camera altitude that fits a country's main landmass in view.
export function altitudeFor(feat) {
  const g = feat.geometry;
  const polys = g.type === 'Polygon' ? [g.coordinates] : g.coordinates;
  const ring = polys.reduce((a, b) => (b[0].length > a[0].length ? b : a))[0];
  const lats = ring.map((p) => p[1]);
  const lngs = ring.map((p) => p[0]);
  const span = Math.max(Math.max(...lats) - Math.min(...lats), Math.max(...lngs) - Math.min(...lngs));
  return Math.min(1.7, Math.max(0.45, span / 32));
}
