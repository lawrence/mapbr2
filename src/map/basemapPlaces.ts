import { VectorTile } from '@mapbox/vector-tile'
import { PbfReader } from 'pbf'
import type { Place } from '@/lib/dataset'

/** Neighbourhood-scale names name squares and pins first; boroughs and cities only as a fallback. */
const FINE = new Set(['neighbourhood', 'quarter', 'hamlet', 'village', 'town'])
const COARSE = new Set(['suburb', 'city'])

export interface BasemapPlaces {
  /** names for squares and pins, fine ones unmarked, coarse ones flagged */
  names: Place[]
  /** boroughs and districts (OpenMapTiles class "suburb"), lettered large on the map */
  districts: Place[]
}

let tileTemplate: Promise<string> | null = null
function template() {
  tileTemplate ??= fetch('https://tiles.openfreemap.org/planet')
    .then((r) => r.json())
    .then((tj: { tiles: string[] }) => tj.tiles[0])
  return tileTemplate
}

function tileRange(b: [number, number, number, number], z: number) {
  const n = 2 ** z
  const tx = (lon: number) => Math.min(n - 1, Math.max(0, Math.floor(((lon + 180) / 360) * n)))
  const ty = (lat: number) => {
    const r = (lat * Math.PI) / 180
    return Math.min(n - 1, Math.max(0, Math.floor(((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2) * n)))
  }
  return { x0: tx(b[0]), x1: tx(b[2]), y0: ty(b[3]), y1: ty(b[1]) }
}

/**
 * Reads the basemap's place labels over a dataset's extent, at the finest zoom
 * that fits in `maxTiles` (neighbourhoods only exist in zoom-14 tiles), so names
 * do not depend on what happens to be on screen.
 */
export async function fetchBasemapPlaces(bounds: [number, number, number, number], maxTiles = 24): Promise<BasemapPlaces> {
  let z = 14
  let r = tileRange(bounds, z)
  while (z > 8 && (r.x1 - r.x0 + 1) * (r.y1 - r.y0 + 1) > maxTiles) r = tileRange(bounds, --z)
  const url = await template()
  const jobs: [number, number][] = []
  for (let x = r.x0; x <= r.x1; x++) for (let y = r.y0; y <= r.y1; y++) jobs.push([x, y])
  const names = new Map<string, Place>()
  const districts = new Map<string, Place>()
  const n2 = 2 ** z
  await Promise.all(
    jobs.map(async ([x, y]) => {
      const res = await fetch(url.replace('{z}', String(z)).replace('{x}', String(x)).replace('{y}', String(y)))
      if (!res.ok) return
      const layer = new VectorTile(new PbfReader(new Uint8Array(await res.arrayBuffer()))).layers.place
      for (let i = 0; i < (layer?.length ?? 0); i++) {
        const f = layer.feature(i)
        const cls = String(f.properties.class)
        const name = String(f.properties['name:en'] || f.properties.name || '')
        if (!name || f.type !== 1 || (!FINE.has(cls) && !COARSE.has(cls))) continue
        const pt = f.loadGeometry()[0]?.[0]
        if (!pt) continue
        const lon = ((x + pt.x / f.extent) / n2) * 360 - 180
        const lat = (Math.atan(Math.sinh(Math.PI * (1 - (2 * (y + pt.y / f.extent)) / n2))) * 180) / Math.PI
        const place: Place = { name, lon, lat, coarse: COARSE.has(cls) }
        if (!names.has(name)) names.set(name, place)
        if (cls === 'suburb' && !districts.has(name)) districts.set(name, place)
      }
    }),
  )
  return { names: [...names.values()], districts: [...districts.values()] }
}
