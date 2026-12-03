import { CITY_GUIDE, cityKey, countryKey } from './cities.js';

// Loose form for comparing typed names: "New York" ~ "New York City", "Munchen" ~ "München", "Washington DC" ~ "Washington, D.C."
const norm = (s) =>
  (s ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]/gu, '')
    .replace(/city$/, '');

// How well a search query matches a name (English or local): 3 exact, 2 starts with, 1 contains, 0 not at all.
export function matchScore(query, ...names) {
  const q = norm(query);
  if (!q) return 0;
  return Math.max(0, ...names.filter(Boolean).map((n) => (norm(n) === q ? 3 : norm(n).startsWith(q) ? 2 : norm(n).includes(q) ? 1 : 0)));
}

// Does a free-text city (from an entry) refer to this city? Matches English or local name.
export const cityMatches = (city, text) => !!norm(text) && [city.name, city.local].some((n) => n && norm(n) === norm(text));
export const findCity = (cities, text) => cities.find((c) => cityMatches(c, text));

// Guide cities plus any extra cities the user has written about, for one country.
export function citiesFor(country, { pins = [], entries = [], places = [] } = {}) {
  const list = (CITY_GUIDE[country] ?? []).map((c) => ({ ...c, guide: true }));
  for (const pl of places.filter((x) => x.country === country)) {
    if (!list.some((c) => cityMatches(c, pl.name))) {
      list.push({ name: pl.name, local: '', region: pl.region ?? '', lat: pl.lat, lng: pl.lng, guide: false, placeId: pl.id });
    }
  }
  const add = (name, lat, lng) => {
    if (!name) return;
    const existing = list.find((c) => cityMatches(c, name));
    if (existing) {
      if (existing.lat == null && lat != null) Object.assign(existing, { lat, lng });
      return;
    }
    list.push({ name, local: '', region: '', lat, lng, guide: false });
  };
  pins.filter((p) => p.country === country).forEach((p) => add(p.city, p.lat, p.lng));
  entries.forEach((e) => add(e.city, e.lat, e.lng));
  return list;
}

export function visitState(country, visits, cities) {
  const visitedCities = cities.filter((c) => visits.has(cityKey(country, c.name)));
  return {
    marked: visits.has(countryKey(country)),
    visitedCities,
    visited: visits.has(countryKey(country)) || visitedCities.length > 0,
  };
}

// Visited countries = explicitly marked, or containing a visited city.
export function visitedCountries(visits) {
  const out = new Set();
  for (const k of visits) {
    if (k.startsWith('country:')) out.add(k.slice(8));
    else if (k.startsWith('city:')) out.add(k.slice(5, k.lastIndexOf('/')));
  }
  return out;
}

export { cityKey, countryKey, CITY_GUIDE };
