async function request(url, options) {
  const res = await fetch(url, options);
  if (res.status === 204) return null;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
  return data;
}

function toFormData(fields, files) {
  const fd = new FormData();
  for (const [k, v] of Object.entries(fields)) if (v != null) fd.append(k, v);
  for (const f of files) fd.append('files', f);
  return fd;
}

const serverApi = {
  summary: () => request('/api/summary'),
  entriesFor: (country) => request(`/api/entries?country=${encodeURIComponent(country)}`),
  search: (q) => request(`/api/entries?q=${encodeURIComponent(q)}`),
  create: (fields, files) => request('/api/entries', { method: 'POST', body: toFormData(fields, files) }),
  update: (id, fields, files) => request(`/api/entries/${id}`, { method: 'PUT', body: toFormData(fields, files) }),
  remove: (id) => request(`/api/entries/${id}`, { method: 'DELETE' }),
  removeMedia: (id) => request(`/api/media/${id}`, { method: 'DELETE' }),
  addPlace: (place) =>
    request('/api/places', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(place),
    }),
  updatePlace: (id, place) =>
    request(`/api/places/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(place),
    }),
  removePlace: (id) => request(`/api/places/${id}`, { method: 'DELETE' }),
  setVisited: (key, visited) =>
    request('/api/visits', {
      method: visited ? 'POST' : 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ key }),
    }),
};

// Static builds (GitHub Pages) have no server, so data is kept in the browser.
export const LOCAL_MODE = import.meta.env.VITE_STORAGE === 'local';
export const api = LOCAL_MODE ? (await import('./localApi.js')).localApi : serverApi;

export const CATEGORIES = [
  { id: 'city', label: 'City', icon: '🏙️' },
  { id: 'culture', label: 'Culture', icon: '🎭' },
  { id: 'nation', label: 'Nation', icon: '🏛️' },
  { id: 'language', label: 'Language', icon: '🗣️' },
  { id: 'general', label: 'General', icon: '📝' },
];
export const categoryOf = (id) => CATEGORIES.find((c) => c.id === id) ?? CATEGORIES[4];
