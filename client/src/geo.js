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

export const findCountry = (name) => countries.find((f) => f.properties.name === name);
