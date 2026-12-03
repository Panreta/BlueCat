import express from 'express';
import cors from 'cors';
import multer from 'multer';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { db, UPLOAD_DIR } from './db.js';

const PORT = Number(process.env.PORT) || 4000;
const CATEGORIES = ['city', 'culture', 'nation', 'language', 'general'];
const MAX_FILE_BYTES = 500 * 1024 * 1024;

const app = express();
app.use(cors());
app.use(express.json());

const upload = multer({
  storage: multer.diskStorage({
    destination: UPLOAD_DIR,
    filename: (_req, file, cb) => {
      const ext = path.extname(file.originalname).toLowerCase().replace(/[^.a-z0-9]/g, '');
      cb(null, `${crypto.randomUUID()}${ext}`);
    },
  }),
  limits: { fileSize: MAX_FILE_BYTES },
});

const stmts = {
  summary: db.prepare(`
    SELECT country, COUNT(*) AS count, MAX(updated_at) AS last_updated
    FROM entries GROUP BY country`),
  cityCounts: db.prepare(`
    SELECT country, city, COUNT(*) AS count
    FROM entries WHERE city IS NOT NULL AND city != '' GROUP BY country, city`),
  pins: db.prepare(`
    SELECT id, country, city, title, category, lat, lng
    FROM entries WHERE lat IS NOT NULL AND lng IS NOT NULL`),
  byCountry: db.prepare(`SELECT * FROM entries WHERE country = ? ORDER BY updated_at DESC`),
  search: db.prepare(`
    SELECT * FROM entries
    WHERE title LIKE ?1 OR body LIKE ?1 OR city LIKE ?1 OR country LIKE ?1
    ORDER BY updated_at DESC LIMIT 100`),
  get: db.prepare(`SELECT * FROM entries WHERE id = ?`),
  insert: db.prepare(`
    INSERT INTO entries (country, city, category, title, body, lat, lng, visited_on)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)`),
  update: db.prepare(`
    UPDATE entries SET city = ?, category = ?, title = ?, body = ?, lat = ?, lng = ?,
      visited_on = ?, updated_at = datetime('now')
    WHERE id = ?`),
  touch: db.prepare(`UPDATE entries SET updated_at = datetime('now') WHERE id = ?`),
  delete: db.prepare(`DELETE FROM entries WHERE id = ?`),
  mediaFor: db.prepare(`SELECT * FROM media WHERE entry_id = ? ORDER BY id`),
  mediaGet: db.prepare(`SELECT * FROM media WHERE id = ?`),
  mediaInsert: db.prepare(`
    INSERT INTO media (entry_id, filename, original_name, mime_type, size) VALUES (?, ?, ?, ?, ?)`),
  mediaDelete: db.prepare(`DELETE FROM media WHERE id = ?`),
  places: db.prepare(`SELECT * FROM places ORDER BY name`),
  placeAdd: db.prepare(`INSERT INTO places (country, region, name, lat, lng) VALUES (?, ?, ?, ?, ?)`),
  placeRemove: db.prepare(`DELETE FROM places WHERE id = ?`),
  placeGet: db.prepare(`SELECT * FROM places WHERE id = ?`),
  placeUpdate: db.prepare(`UPDATE places SET region = ?, name = ?, lat = ?, lng = ? WHERE id = ?`),
  renameEntryCity: db.prepare(`UPDATE entries SET city = ? WHERE country = ? AND city = ?`),
  renameVisit: db.prepare(`UPDATE OR IGNORE visits SET key = ? WHERE key = ?`),
  visits: db.prepare(`SELECT key FROM visits ORDER BY created_at`),
  visitAdd: db.prepare(`INSERT OR IGNORE INTO visits (key) VALUES (?)`),
  visitRemove: db.prepare(`DELETE FROM visits WHERE key = ?`),
};

const withMedia = (entry) => ({
  ...entry,
  media: stmts.mediaFor.all(entry.id).map((m) => ({ ...m, url: `/uploads/${m.filename}` })),
});

const removeFile = (filename) => fs.rm(path.join(UPLOAD_DIR, filename), { force: true }, () => {});

function parseEntry(body, { partial = false } = {}) {
  const title = String(body.title ?? '').trim();
  const category = CATEGORIES.includes(body.category) ? body.category : 'general';
  if (!partial && !String(body.country ?? '').trim()) throw new Error('country is required');
  if (!title) throw new Error('title is required');
  const num = (v) => (v === '' || v == null || Number.isNaN(Number(v)) ? null : Number(v));
  return {
    country: String(body.country ?? '').trim(),
    city: String(body.city ?? '').trim() || null,
    category,
    title,
    body: String(body.body ?? ''),
    lat: num(body.lat),
    lng: num(body.lng),
    visited_on: String(body.visited_on ?? '').trim() || null,
  };
}

function saveFiles(entryId, files = []) {
  for (const f of files) {
    stmts.mediaInsert.run(entryId, f.filename, f.originalname, f.mimetype, f.size);
  }
}

// Countries that have at least one entry, for coloring the globe.
app.get('/api/summary', (_req, res) => {
  res.json({
    countries: stmts.summary.all(),
    pins: stmts.pins.all(),
    cityCounts: stmts.cityCounts.all(),
    visits: stmts.visits.all().map((v) => v.key),
    places: stmts.places.all(),
  });
});

app.post('/api/places', (req, res) => {
  const { country, region, name, lat, lng } = req.body ?? {};
  if (!String(country ?? '').trim() || !String(name ?? '').trim()) {
    return res.status(400).json({ error: 'country and name are required' });
  }
  if (!Number.isFinite(Number(lat)) || !Number.isFinite(Number(lng))) {
    return res.status(400).json({ error: 'a location is required' });
  }
  const { lastInsertRowid } = stmts.placeAdd.run(
    String(country).trim(), String(region ?? '').trim() || null, String(name).trim(), Number(lat), Number(lng),
  );
  res.status(201).json({ id: Number(lastInsertRowid) });
});

// Edit one of your own cities. Renaming carries its notes and its been-here mark over to the new name.
app.put('/api/places/:id', (req, res) => {
  const old = stmts.placeGet.get(Number(req.params.id));
  if (!old) return res.status(404).json({ error: 'city not found' });
  const { region, name, lat, lng } = req.body ?? {};
  if (!String(name ?? '').trim()) return res.status(400).json({ error: 'name is required' });
  if (!Number.isFinite(Number(lat)) || !Number.isFinite(Number(lng))) {
    return res.status(400).json({ error: 'a location is required' });
  }
  const newName = String(name).trim();
  stmts.placeUpdate.run(String(region ?? '').trim() || null, newName, Number(lat), Number(lng), old.id);
  if (newName !== old.name) {
    stmts.renameEntryCity.run(newName, old.country, old.name);
    stmts.renameVisit.run(`city:${old.country}/${newName}`, `city:${old.country}/${old.name}`);
    stmts.visitRemove.run(`city:${old.country}/${old.name}`);
  }
  res.json({ id: old.id });
});

app.delete('/api/places/:id', (req, res) => {
  stmts.placeRemove.run(Number(req.params.id));
  res.status(204).end();
});

const visitKey = (req) => {
  const key = String(req.body?.key ?? '');
  return /^(country|city):.+/.test(key) ? key : null;
};

app.post('/api/visits', (req, res) => {
  const key = visitKey(req);
  if (!key) return res.status(400).json({ error: 'invalid key' });
  stmts.visitAdd.run(key);
  res.status(204).end();
});

app.delete('/api/visits', (req, res) => {
  const key = visitKey(req);
  if (!key) return res.status(400).json({ error: 'invalid key' });
  stmts.visitRemove.run(key);
  res.status(204).end();
});

app.get('/api/entries', (req, res) => {
  const { country, q } = req.query;
  let rows;
  if (country) rows = stmts.byCountry.all(String(country));
  else if (q) rows = stmts.search.all(`%${q}%`);
  else return res.status(400).json({ error: 'country or q is required' });
  res.json(rows.map(withMedia));
});

app.get('/api/entries/:id', (req, res) => {
  const entry = stmts.get.get(Number(req.params.id));
  if (!entry) return res.status(404).json({ error: 'not found' });
  res.json(withMedia(entry));
});

app.post('/api/entries', upload.array('files'), (req, res) => {
  let e;
  try {
    e = parseEntry(req.body);
  } catch (err) {
    (req.files ?? []).forEach((f) => removeFile(f.filename));
    return res.status(400).json({ error: err.message });
  }
  const { lastInsertRowid } = stmts.insert.run(
    e.country, e.city, e.category, e.title, e.body, e.lat, e.lng, e.visited_on,
  );
  saveFiles(lastInsertRowid, req.files);
  res.status(201).json(withMedia(stmts.get.get(lastInsertRowid)));
});

app.put('/api/entries/:id', upload.array('files'), (req, res) => {
  const id = Number(req.params.id);
  if (!stmts.get.get(id)) {
    (req.files ?? []).forEach((f) => removeFile(f.filename));
    return res.status(404).json({ error: 'not found' });
  }
  let e;
  try {
    e = parseEntry(req.body, { partial: true });
  } catch (err) {
    (req.files ?? []).forEach((f) => removeFile(f.filename));
    return res.status(400).json({ error: err.message });
  }
  stmts.update.run(e.city, e.category, e.title, e.body, e.lat, e.lng, e.visited_on, id);
  saveFiles(id, req.files);
  res.json(withMedia(stmts.get.get(id)));
});

app.delete('/api/entries/:id', (req, res) => {
  const id = Number(req.params.id);
  const media = stmts.mediaFor.all(id);
  const { changes } = stmts.delete.run(id);
  if (!changes) return res.status(404).json({ error: 'not found' });
  media.forEach((m) => removeFile(m.filename));
  res.status(204).end();
});

app.delete('/api/media/:id', (req, res) => {
  const m = stmts.mediaGet.get(Number(req.params.id));
  if (!m) return res.status(404).json({ error: 'not found' });
  stmts.mediaDelete.run(m.id);
  stmts.touch.run(m.entry_id);
  removeFile(m.filename);
  res.status(204).end();
});

app.use('/uploads', express.static(UPLOAD_DIR, { maxAge: '7d', immutable: true }));

// In production, serve the built client from the same port.
const clientDist = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../client/dist');
if (process.env.NODE_ENV === 'production' && fs.existsSync(clientDist)) {
  app.use(express.static(clientDist));
  app.get('/{*splat}', (_req, res) => res.sendFile(path.join(clientDist, 'index.html')));
}

app.use((err, _req, res, _next) => {
  const status = err instanceof multer.MulterError ? 400 : 500;
  res.status(status).json({ error: err.message });
});

app.listen(PORT, () => console.log(`BlueCat server on http://localhost:${PORT}`));
