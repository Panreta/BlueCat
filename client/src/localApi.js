// Browser-only backend for static hosting (GitHub Pages): entries and files live in IndexedDB.
const DB_NAME = 'bluecat';
const CATEGORIES = ['city', 'culture', 'nation', 'language', 'general'];

let dbPromise;
function openDb() {
  dbPromise ??= new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 3);
    req.onupgradeneeded = (e) => {
      const db = req.result;
      if (e.oldVersion < 1) {
        db.createObjectStore('entries', { keyPath: 'id', autoIncrement: true }).createIndex('country', 'country');
        db.createObjectStore('media', { keyPath: 'id', autoIncrement: true }).createIndex('entry_id', 'entry_id');
      }
      if (e.oldVersion < 2) db.createObjectStore('visits', { keyPath: 'key' });
      if (e.oldVersion < 3) db.createObjectStore('places', { keyPath: 'id', autoIncrement: true });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return dbPromise;
}

const promisify = (req) =>
  new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });

async function tx(stores, mode, fn) {
  const db = await openDb();
  const t = db.transaction(stores, mode);
  const result = await fn(...[].concat(stores).map((s) => t.objectStore(s)));
  await new Promise((resolve, reject) => {
    t.oncomplete = resolve;
    t.onerror = t.onabort = () => reject(t.error);
  });
  return result;
}

const now = () => new Date().toISOString().slice(0, 19).replace('T', ' ');
const urls = new Map();
const urlFor = (m) => {
  if (!urls.has(m.id)) urls.set(m.id, URL.createObjectURL(m.blob));
  return urls.get(m.id);
};
const publicMedia = ({ blob, ...m }) => ({ ...m, url: urlFor({ ...m, blob }) });

async function withMedia(entries) {
  return tx('media', 'readonly', async (media) => {
    const out = [];
    for (const e of entries) {
      const ms = await promisify(media.index('entry_id').getAll(e.id));
      out.push({ ...e, media: ms.sort((a, b) => a.id - b.id).map(publicMedia) });
    }
    return out;
  });
}

function parseEntry(fields) {
  const title = String(fields.title ?? '').trim();
  if (!title) throw new Error('title is required');
  const num = (v) => (v === '' || v == null || Number.isNaN(Number(v)) ? null : Number(v));
  return {
    city: String(fields.city ?? '').trim() || null,
    category: CATEGORIES.includes(fields.category) ? fields.category : 'general',
    title,
    body: String(fields.body ?? ''),
    lat: num(fields.lat),
    lng: num(fields.lng),
    visited_on: String(fields.visited_on ?? '').trim() || null,
  };
}

const mediaRecord = (entryId, file) => ({
  entry_id: entryId,
  filename: file.name,
  original_name: file.name,
  mime_type: file.type || 'application/octet-stream',
  size: file.size,
  blob: file,
  created_at: now(),
});

const allEntries = () => tx('entries', 'readonly', (s) => promisify(s.getAll()));
const byUpdated = (a, b) => b.updated_at.localeCompare(a.updated_at);

export const localApi = {
  async summary() {
    const entries = await allEntries();
    const by = {};
    for (const e of entries) {
      by[e.country] ??= { country: e.country, count: 0, last_updated: e.updated_at };
      by[e.country].count++;
      if (e.updated_at > by[e.country].last_updated) by[e.country].last_updated = e.updated_at;
    }
    const pins = entries
      .filter((e) => e.lat != null && e.lng != null)
      .map(({ id, country, city, title, category, lat, lng }) => ({ id, country, city, title, category, lat, lng }));
    const byCity = {};
    for (const e of entries.filter((e) => e.city)) {
      byCity[`${e.country}/${e.city}`] ??= { country: e.country, city: e.city, count: 0 };
      byCity[`${e.country}/${e.city}`].count++;
    }
    const visits = await tx('visits', 'readonly', (s) => promisify(s.getAllKeys()));
    const places = await tx('places', 'readonly', (s) => promisify(s.getAll()));
    return { countries: Object.values(by), pins, cityCounts: Object.values(byCity), visits, places };
  },

  async addPlace({ country, region, name, lat, lng }) {
    if (!String(country ?? '').trim() || !String(name ?? '').trim()) throw new Error('country and name are required');
    if (!Number.isFinite(Number(lat)) || !Number.isFinite(Number(lng))) throw new Error('a location is required');
    const place = {
      country: country.trim(), region: String(region ?? '').trim() || null, name: name.trim(),
      lat: Number(lat), lng: Number(lng), created_at: now(),
    };
    const id = await tx('places', 'readwrite', (s) => promisify(s.add(place)));
    return { id };
  },

  async updatePlace(id, { region, name, lat, lng }) {
    if (!String(name ?? '').trim()) throw new Error('name is required');
    if (!Number.isFinite(Number(lat)) || !Number.isFinite(Number(lng))) throw new Error('a location is required');
    const newName = name.trim();
    await tx(['places', 'entries', 'visits'], 'readwrite', async (places, entries, visits) => {
      const old = await promisify(places.get(id));
      if (!old) throw new Error('city not found');
      places.put({ ...old, region: String(region ?? '').trim() || null, name: newName, lat: Number(lat), lng: Number(lng) });
      if (newName === old.name) return;
      // Renaming carries its notes and its been-here mark over to the new name.
      for (const e of await promisify(entries.index('country').getAll(old.country))) {
        if (e.city === old.name) entries.put({ ...e, city: newName });
      }
      const oldKey = `city:${old.country}/${old.name}`;
      const visit = await promisify(visits.get(oldKey));
      if (visit) {
        visits.delete(oldKey);
        visits.put({ ...visit, key: `city:${old.country}/${newName}` });
      }
    });
    return { id };
  },
  async removePlace(id) {
    await tx('places', 'readwrite', (s) => s.delete(id));
    return null;
  },

  async setVisited(key, visited) {
    await tx('visits', 'readwrite', (s) => (visited ? s.put({ key, created_at: now() }) : s.delete(key)));
    return null;
  },

  async entriesFor(country) {
    const rows = await tx('entries', 'readonly', (s) => promisify(s.index('country').getAll(country)));
    return withMedia(rows.sort(byUpdated));
  },

  async search(q) {
    const needle = q.toLowerCase();
    const rows = (await allEntries()).filter((e) =>
      [e.title, e.body, e.city, e.country].some((v) => v?.toLowerCase().includes(needle)),
    );
    return withMedia(rows.sort(byUpdated).slice(0, 100));
  },

  async create(fields, files) {
    const country = String(fields.country ?? '').trim();
    if (!country) throw new Error('country is required');
    const entry = { country, ...parseEntry(fields), created_at: now(), updated_at: now() };
    const id = await tx(['entries', 'media'], 'readwrite', async (entries, media) => {
      const id = await promisify(entries.add(entry));
      for (const f of files) media.add(mediaRecord(id, f));
      return id;
    });
    return (await withMedia([{ ...entry, id }]))[0];
  },

  async update(id, fields, files) {
    const updated = await tx(['entries', 'media'], 'readwrite', async (entries, media) => {
      const existing = await promisify(entries.get(id));
      if (!existing) throw new Error('not found');
      const next = { ...existing, ...parseEntry(fields), updated_at: now() };
      entries.put(next);
      for (const f of files) media.add(mediaRecord(id, f));
      return next;
    });
    return (await withMedia([updated]))[0];
  },

  async remove(id) {
    await tx(['entries', 'media'], 'readwrite', async (entries, media) => {
      const keys = await promisify(media.index('entry_id').getAllKeys(id));
      keys.forEach((k) => media.delete(k));
      entries.delete(id);
    });
    return null;
  },

  async removeMedia(id) {
    await tx(['entries', 'media'], 'readwrite', async (entries, media) => {
      const m = await promisify(media.get(id));
      if (!m) return;
      media.delete(id);
      const e = await promisify(entries.get(m.entry_id));
      if (e) entries.put({ ...e, updated_at: now() });
    });
    URL.revokeObjectURL(urls.get(id));
    urls.delete(id);
    return null;
  },

  // Backup: one JSON file with media embedded as data URLs.
  async exportAll() {
    const entries = await allEntries();
    const media = await tx('media', 'readonly', (s) => promisify(s.getAll()));
    const visits = await tx('visits', 'readonly', (s) => promisify(s.getAll()));
    const places = await tx('places', 'readonly', (s) => promisify(s.getAll()));
    const toDataUrl = (blob) =>
      new Promise((resolve, reject) => {
        const r = new FileReader();
        r.onload = () => resolve(r.result);
        r.onerror = () => reject(r.error);
        r.readAsDataURL(blob);
      });
    const packed = [];
    for (const { blob, ...m } of media) packed.push({ ...m, data: await toDataUrl(blob) });
    return new Blob([JSON.stringify({ app: 'bluecat', version: 3, entries, media: packed, visits, places })], {
      type: 'application/json',
    });
  },

  async importAll(file) {
    const data = JSON.parse(await file.text());
    if (data.app !== 'bluecat') throw new Error('Not a BlueCat backup file');
    const blobs = await Promise.all(data.media.map((m) => fetch(m.data).then((r) => r.blob())));
    await tx(['entries', 'media', 'visits', 'places'], 'readwrite', async (entries, media, visits, places) => {
      (data.visits ?? []).forEach((v) => visits.put(v));
      (data.places ?? []).forEach(({ id: _id, ...pl }) => places.add(pl));
      const idMap = new Map();
      for (const { id, ...e } of data.entries) idMap.set(id, await promisify(entries.add(e)));
      data.media.forEach(({ id, data: _d, entry_id, ...m }, i) => {
        if (idMap.has(entry_id)) media.add({ ...m, entry_id: idMap.get(entry_id), blob: blobs[i] });
      });
    });
    return data.entries.length;
  },
};
