import { VectorTile } from '@mapbox/vector-tile'
import { PbfReader } from 'pbf'
import { emptyRaw, pushRaw, type RawRows } from './dataset.ts'
import { parseTimeOfDay } from './time.ts'

export interface TilesetParams {
  token: string
  /** "user.abc123" or "mapbox://user.abc123" */
  tileset: string
  sourceLayer?: string
  countProp?: string
  timeProp?: string
}

export interface TileJSON {
  name?: string
  bounds?: [number, number, number, number]
  minzoom?: number
  maxzoom?: number
  vector_layers?: { id: string; fields: Record<string, string> }[]
}

export class TilesetError extends Error {}

export const MAX_TILES = 96

export function tilesetId(raw: string) {
  return raw.trim().replace(/^mapbox:\/\//, '')
}

export async function fetchTileJSON(p: TilesetParams): Promise<TileJSON> {
  const id = tilesetId(p.tileset)
  if (!id) throw new TilesetError('Enter a tileset ID, like mapbox://username.abc123.')
  if (!p.token.trim()) throw new TilesetError('Enter a Mapbox access token (it starts with pk.).')
  const res = await fetch(`https://api.mapbox.com/v4/${encodeURIComponent(id)}.json?secure&access_token=${encodeURIComponent(p.token.trim())}`)
  if (res.status === 401) throw new TilesetError('Mapbox rejected the access token. Check it is a public token (pk.) with the tilesets scope.')
  if (res.status === 404) throw new TilesetError(`No tileset called ${id} was found for this token.`)
  if (!res.ok) throw new TilesetError(`Mapbox answered with HTTP ${res.status}.`)
  return res.json()
}

function tileRange(bounds: [number, number, number, number], z: number) {
  const n = 2 ** z
  const tx = (lon: number) => Math.min(n - 1, Math.max(0, Math.floor(((lon + 180) / 360) * n)))
  const ty = (lat: number) => {
    const r = (lat * Math.PI) / 180
    return Math.min(n - 1, Math.max(0, Math.floor(((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2) * n)))
  }
  const [w, s, e, nn] = bounds
  return { x0: tx(w), x1: tx(e), y0: ty(nn), y1: ty(s) }
}

/**
 * Downloads every tile of a point tileset at its minimum zoom (where Mapbox keeps
 * the full feature set for small extents) and decodes the points into raw rows.
 */
export async function loadTilesetRows(
  p: TilesetParams,
  onProgress?: (done: number, total: number) => void,
): Promise<{ rows: RawRows; tilejson: TileJSON; sourceLayer: string; skipped: number }> {
  const tj = await fetchTileJSON(p)
  const layers = tj.vector_layers ?? []
  const sourceLayer = p.sourceLayer?.trim() || layers[0]?.id
  if (!sourceLayer) throw new TilesetError('This tileset has no vector layers.')
  const layerInfo = layers.find((l) => l.id === sourceLayer)
  if (!layerInfo) throw new TilesetError(`No source layer called ${sourceLayer}. Layers here: ${layers.map((l) => l.id).join(', ')}.`)
  const timeProp = p.timeProp?.trim() || 'time'
  if (!(timeProp in layerInfo.fields)) throw new TilesetError(`The layer has no "${timeProp}" field. Fields: ${Object.keys(layerInfo.fields).join(', ')}.`)
  const countProp = p.countProp?.trim() || ''
  const z = Math.max(0, Math.round(tj.minzoom ?? 0))
  const { x0, x1, y0, y1 } = tileRange(tj.bounds ?? [-180, -85, 180, 85], z)
  const jobs: [number, number][] = []
  for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) jobs.push([x, y])
  if (jobs.length > MAX_TILES) {
    throw new TilesetError(`This tileset spans ${jobs.length} tiles at zoom ${z}; mapbR reads up to ${MAX_TILES}. Upload a tileset covering one city or region.`)
  }
  const id = tilesetId(p.tileset)
  let rows = emptyRaw(1 << 16)
  let done = 0
  let skipped = 0
  const n2 = 2 ** z
  const decode = (buf: ArrayBuffer, x: number, y: number) => {
    const vt = new VectorTile(new PbfReader(new Uint8Array(buf)))
    const layer = vt.layers[sourceLayer]
    if (!layer) return
    for (let i = 0; i < layer.length; i++) {
      const f = layer.feature(i)
      if (f.type !== 1) continue
      const props = f.properties
      const t = parseTimeOfDay(props[timeProp])
      if (t === null) {
        skipped++
        continue
      }
      const count = countProp ? Number(props[countProp]) : 1
      const ext = f.extent
      for (const ring of f.loadGeometry()) {
        for (const pt of ring) {
          if (pt.x < 0 || pt.y < 0 || pt.x >= ext || pt.y >= ext) continue // buffer duplicate
          const lon = ((x + pt.x / ext) / n2) * 360 - 180
          const lat = (Math.atan(Math.sinh(Math.PI * (1 - (2 * (y + pt.y / ext)) / n2))) * 180) / Math.PI
          rows = pushRaw(rows, lon, lat, t, Number.isFinite(count) && count > 0 ? count : 1)
        }
      }
    }
  }
  const token = encodeURIComponent(p.token.trim())
  let cursor = 0
  const worker = async () => {
    while (cursor < jobs.length) {
      const [x, y] = jobs[cursor++]
      const res = await fetch(`https://api.mapbox.com/v4/${encodeURIComponent(id)}/${z}/${x}/${y}.vector.pbf?access_token=${token}`)
      if (res.ok) decode(await res.arrayBuffer(), x, y)
      else if (res.status !== 404) throw new TilesetError(`A tile failed to load (HTTP ${res.status}).`)
      onProgress?.(++done, jobs.length)
    }
  }
  await Promise.all(Array.from({ length: 6 }, worker))
  return { rows, tilejson: tj, sourceLayer, skipped }
}
