# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Vite + React + Tailwind + shadcn/ui, built to static files and deployed to GitHub Pages (custom domain mapbr2.lare.me; the original stays at mapbr.lare.me) by a GitHub Action. Motion is in scope (the user asked for animations). Open decision: map renderer for the CSV path (Mapbox GL JS is required for the Mapbox tileset path; MapLibre GL could render CSV data without a token).

## Users

Two audiences, weighted equally (confirmed):

- **Portfolio visitors** arriving from lare.me, usually on a laptop, who should see the tool working immediately with zero setup.
- **People with their own time-stamped coordinate data** (students, analysts, open-data tinkerers) who want a shareable time-of-day map without writing code.

## Product Purpose

mapbR ("MapB(ox) R(endering)") plots point data across a single 24-hour day and lets you scrub through the time of day to see where things happen when. It began in an independent study to stop hand-writing a new HTML/JS file for every Mapbox map. Success: a visitor reads the time-of-day pattern within seconds of arriving; a data owner goes from a CSV or tileset to a shareable map without code.

## Positioning

Time of day is the axis. mapbR deliberately collapses dates and asks one question: at what hour does this happen, and where? It is not a general GIS, dashboard, or heatmap builder.

## Operating Context

- Data: a CSV in first normal form with `lat`, `lon`, `time` (`HH:MM:SS`) and an optional count property (one row per occurrence, or pre-aggregated counts).
- Two input paths (confirmed): (1) a CSV dropped in the browser and parsed client-side; (2) a Mapbox tileset via access token, tileset ID (`mapbox://…`), source layer, and count property.
- Time slider granularity: seconds or minutes, with a step size.
- Start view: latitude, longitude, zoom.
- Clicking a point shows its time and occurrence count.
- Static hosting only: no server, no database.

## Capabilities and Constraints

- Anything shareable must be encodable in a URL or point at hosted data (a Mapbox tileset or a hosted CSV URL). How a CSV-only map is shared is an open decision.
- Mapbox free tier caps tileset uploads (the existing docs cite 1 GB per CSV).
- Bugs in the current build the rebuild must not carry over: `minutes2HMS` swaps minutes and seconds; form validation checks only the first input; the "Map URL" and "Map ID" fields are wired to each other's values.

## Brand Commitments

- Name: **mapbR** (lowercase m, capital R). The 2017 Bootstrap look is not a commitment.

## Evidence on Hand

- **NYPD Complaint Data Historic** example: 2013–2015 complaints with dates stripped and occurrences counted per minute of day. Mapbox tileset `mapbox://12parkl.61uo1wcn`, source layer `NYPD_Complaint_Data_Historic-811nyd`, property `occ`, start view 40.7128, −74.0059, zoom 12. The existing public token lives in the current site's code.
- Tutorial content on the current site: purpose, documentation (1NF CSV rules, `time` column naming, Mapbox upload steps, field-by-field guide), and the worked example.
- Python helper scripts from the independent study, linked from the docs.
- No testimonials, user counts, press, or benchmarks exist. Do not invent them.

## Product Principles

1. The 24-hour axis is always in view; every other control serves it.
2. Zero setup to a working map: the app opens on a live example.
3. Bringing your own data is one step from the demo, not a separate product.
4. Data stays with its owner: CSVs are parsed in the browser.
5. Shareable is the point (from the original purpose); the share mechanism is still open.
