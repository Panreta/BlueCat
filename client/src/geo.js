import { feature } from 'topojson-client';
import world from 'world-atlas/countries-110m.json';
import small from './data/small-countries.json';

// The 1:110m map leaves out small countries (Singapore, Malta, Bahrain…); small-countries.json adds them from
// the 1:50m map (Hong Kong and Macao stay in China's city guide instead).
export const countries = [
  ...feature(world, world.objects.countries).features.filter((f) => f.properties.name !== 'Antarctica'),
  ...small.features,
];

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

// Read a typed latitude or longitude: "34.69", "-126.72", "47°9′S", "126 43 W", "南纬47°9′", "西经126°43′".
// Returns degrees (south/west negative), or null if it isn't a valid value for that axis.
export function parseCoord(text, axis) {
  let s = String(text ?? '').trim().toUpperCase();
  const zh = { 北纬: 'N', 南纬: 'S', 东经: 'E', 西经: 'W', 東經: 'E', 西經: 'W', 北緯: 'N', 南緯: 'S' };
  for (const [k, v] of Object.entries(zh)) if (s.startsWith(k)) s = s.slice(k.length) + v;
  const hemi = s.match(/[NSEW]/)?.[0];
  const nums = s.replace(/[NSEW]/g, ' ').match(/-?\d+(?:\.\d+)?/g);
  if (!nums || nums.length > 3) return null;
  const [d, m = 0, sec = 0] = nums.map(Number);
  if (m >= 60 || sec >= 60 || (nums.length > 1 && d < 0 && hemi)) return null;
  let v = Math.abs(d) + m / 60 + sec / 3600;
  if (d < 0 || hemi === 'S' || hemi === 'W') v = -v;
  if (hemi && (axis === 'lat') !== (hemi === 'N' || hemi === 'S')) return null;
  const max = axis === 'lat' ? 90 : 180;
  return Math.abs(v) <= max ? v : null;
}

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
