# BlueCat

A personal 3D globe journal: click a country, write notes (city / culture / nation / language / general), attach media, pin places, mark "been here". README.md covers user-facing features; this file is for working on the code.

## Commands

```bash
npm install
npm run dev                      # server :4000 + Vite :5173 (proxies /api, /uploads)
npm run build && npm start       # production, single port :4000
npm run build:pages -w client    # static GitHub Pages build (browser storage)
```

- Node 22.13+ required (server uses built-in `node:sqlite`, no native deps).
- No tests, linter or TypeScript. Verify changes by running `npm run dev` and, for anything touching storage, also `npm run build:pages -w client`.

## Layout

npm workspaces: `server/` (Express 5 + multer + SQLite) and `client/` (React 19 + Vite 6 + react-globe.gl / three.js). Plain JS ES modules, no state library.

- `client/src/App.jsx` — top-level state (summary, selected country, visits, places), wires everything together
- `GlobeView.jsx` — globe, country polygons, China province borders, city dots/labels, pins, glowing been-here spots
- `Sidebar.jsx` — country list, search, filters, Export/Import (local mode only)
- `CountryPanel.jsx` / `CitiesSection.jsx` — country journal, city grid/detail, province grouping, "+ Add a city"
- `EntryForm.jsx` — create/edit entry; city is a select of guide + user cities that moves the pin
- `cities.js` — curated `CITY_GUIDE` (China, USA, Germany, UK) + `cityKey` / `countryKey`
- `provinces.js` — China's provinces and US states (`local` = Chinese name / postal code); shapes in `src/data/china-provinces.json` and `us-states.json` (Natural Earth 1:50m admin-1, coords rounded to 2 decimals). A country listed in `provinceFeatures` never lights up itself on the globe; its provinces light on hover and when selected
- `places.js` — loose city-name matching (`norm`, `cityMatches`, `citiesFor`)
- `geo.js` — world-atlas 110m countries, centers, camera altitude. Country names come from world-atlas (e.g. "United States of America") and are the storage keys; show them through `displayName()` (e.g. China → "China mainland"), never rename the key
- `server/src/db.js` — schema; `server/src/index.js` — REST routes, serves `client/dist` in production

## Two storage backends — keep them in sync

`client/src/api.js` picks the backend at build time via `VITE_STORAGE=local`:

- **Server mode**: `serverApi` → Express → SQLite in `data/bluecat.db`, files in `data/uploads/` (`BLUECAT_DATA_DIR` overrides). Tables: `entries`, `media`, `places`, `visits`.
- **Local mode** (GitHub Pages): `localApi.js` → IndexedDB `bluecat` (stores `entries`, `media`, `places`, `visits`), with `exportAll` / `importAll` backup files.

Any new data feature needs all of: SQLite table/columns in `db.js` (use `CREATE TABLE IF NOT EXISTS` / additive migrations — users have real data), routes in `index.js`, a `serverApi` method, the matching `localApi` method, a bumped IndexedDB version with an `oldVersion <` upgrade step, and inclusion in export/import.

Visit keys are strings: `country:<name>` or `city:<country>/<city>`.

## Deploy

Every push to `main` runs `.github/workflows/pages.yml` → `build:pages` with `BASE_PATH=/<repo>/`. Use relative/`import.meta.env.BASE_URL` paths for static assets (textures live in `client/public/textures/`).

## Gotchas

- `.gitignore` uses `/data/` (root only) so `client/src/data/` stays tracked; don't change it back to `data/`.
- Never commit the root `data/` folder — it is the user's personal journal.

## Conventions

- Match the existing style: small function components, 2-space indent, single quotes, semicolons, compact helpers (`const c = (...) => ({...})`).
- Curated content (cities, provinces) is hand-written data: name, local name, region, lat/lng, rough population, one-sentence intro. Every province/state capital must appear in that country's `CITY_GUIDE` list with `region` set to the province/state name.
- Update README.md when adding user-visible features.
- Commit messages: short imperative subject, then a paragraph explaining what and why.
- After finishing a change, always commit and push to `main` (the user wants the live Pages site updated without being asked). Build the client first to make sure it compiles.
