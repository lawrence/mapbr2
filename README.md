# mapbR

Pins time-stamped points on a map and plays the day minute by minute. Dates are dropped; only the time of day is kept, so you see where things happen at each hour. Live at [mapbr2.lare.me](https://mapbr2.lare.me). A rebuild of the original [mapbR](https://github.com/lawrence/mapbR) (2021).

- **Example:** NYPD Complaint Data Historic (NYC Open Data), 2013–15, 1.38M complaints counted by the minute they were reported.
- **Your data:** a CSV with `lat`, `lon`, `time` and an optional `count` (read in the browser, never uploaded), a CSV from a URL, or a Mapbox point tileset.
- **Share:** the link carries the data source, time, step and view. There is no server.

## Develop

```bash
npm install
npm run dev
```

Vite + React + TypeScript, Tailwind and shadcn/ui (Base UI), MapLibre GL on an OpenFreeMap basemap. Pins, pinholes and the atlas grid are drawn on a canvas over the map (`src/map/pins.ts`).

## Data

`public/data/nypd-complaints-2013-15.mpbr.gz` is built from the original mapbR Mapbox tileset:

```bash
NYPD_MAPBOX_TOKEN=pk.… node scripts/build-example.ts   # re-reads the tileset into the compact .mpbr format
node scripts/build-sample.ts    # writes public/sample-nypd-1800.csv from it
```

## Deploy

Pushing to `main` runs `.github/workflows/deploy.yml`, which builds and publishes `dist/` to GitHub Pages. `public/CNAME` keeps the `mapbr2.lare.me` custom domain. In the repository settings, set Pages › Source to "GitHub Actions".

The Mapbox token for the "Fill in the NYPD example" tileset button is kept out of the repo. Locally it goes in `.env.local` as `VITE_NYPD_MAPBOX_TOKEN=pk.…`; the deploy reads the `NYPD_MAPBOX_TOKEN` repository variable. Without it the button is hidden and everything else works.
