# BlueCat 🌍

A personal 3D globe for recording your understanding of the world. Click a country, write down what you learned about its **cities, culture, nation and language**, and attach **photos, videos and files**. Places you pin show up as markers.

## Run it

Requires Node.js 22.13+ (uses the built-in `node:sqlite`).

```bash
npm install
npm run dev          # API on :4000, UI on http://localhost:5173
```

Production (single port):

```bash
npm run build
npm start            # http://localhost:4000
```

## Deploy on GitHub Pages

Every push to `main` builds and publishes the site via `.github/workflows/pages.yml`.
One-time setup: **Settings → Pages → Build and deployment → Source: GitHub Actions**.

Live at `https://<user>.github.io/BlueCat/`.

GitHub Pages can't run a server, so the Pages build stores everything **in your browser** (IndexedDB) instead of SQLite:

- Your entries are private to that browser on that device. Nothing is uploaded anywhere.
- Use **⬇ Export** in the sidebar to download a backup file, and **⬆ Import** to restore it or move to another device/browser.
- Clearing site data for the page erases the journal, so export regularly.

To build the static version locally: `npm run build:pages -w client`.

## Using it

- **Click a country** on the globe (or in the sidebar) to open its journal.
- **+ New entry**: pick a category (City / Culture / Nation / Language / General), write notes, add a city and date, and drag in photos, videos or documents.
- **📍 Pin on globe**: choosing a city pins the note on it; use *Move* to pick another spot. Notes make their city glow on the globe.
- **City guides** for China mainland, the USA, Germany, the UK, Japan, Singapore and the Netherlands: each country lists its major cities with local name, region, approximate population and a short introduction. Open one from the sidebar or click a country; cities appear as labelled dots on the globe.
- **China's provinces**: all 31 provinces, municipalities and autonomous regions plus Hong Kong and Macau, each with its Chinese name, capital and an introduction. Their borders are drawn on the globe (Natural Earth, public domain); hover over one to light it up, click to open it. Every province has at least its capital in the city list.
- **US states**: all 50 states plus Washington, D.C., each with its postal code, capital and an introduction, drawn and lit on the globe the same way. Every state capital is in the USA city list.
- **Add your own cities** in any country with *+ Add a city*: name it, choose the province or state, and pick where it is on the globe or type its latitude and longitude (decimals like `34.69`, or `47°9′S`, `南纬47°9′`). Open one of your cities and use *Edit this city* to rename it or move it; its notes and been-here mark follow the new name.
- **Mark where you've been**: press *I've been here* on any city or country and it lights up as a glowing teal spot on the globe. Filter the sidebar by *Been there* / *Notes only*, and the city grid by *Been* / *Not yet*.
- **Search** in the sidebar: type a city or country (English or local name, e.g. `京都`, `München`) and click it, or press Enter, to fly there; matching notes are listed below.

## Where your data lives

Everything is local, in `data/` (git-ignored):

- `data/bluecat.db`: SQLite database (`entries`, `media` tables)
- `data/uploads/`: your uploaded files

Back up that folder to keep your journal. Set `BLUECAT_DATA_DIR` to store it elsewhere (e.g. a synced Dropbox/iCloud folder).

## Structure

```
server/  Express API + SQLite + file uploads (multer)
client/  React + Vite + react-globe.gl (three.js)
```

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/api/summary` | Entry counts per country + pins |
| GET | `/api/entries?country=X` / `?q=text` | List entries (with media) |
| POST | `/api/entries` | Create (multipart, `files` field) |
| PUT | `/api/entries/:id` | Update, optionally add files |
| DELETE | `/api/entries/:id` | Delete entry and its files |
| DELETE | `/api/media/:id` | Remove one attachment |
