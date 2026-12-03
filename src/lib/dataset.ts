import { DAY, wrap } from './time.ts'

/** Columnar raw input: one entry per occurrence (or pre-aggregated count). */
export interface RawRows {
  lon: Float64Array
  lat: Float64Array
  /** seconds since midnight */
  t: Float64Array
  n: Float64Array
  length: number
}

export type DatasetSource =
  | { kind: 'example'; id: string }
  | { kind: 'tileset'; token: string; tileset: string; sourceLayer: string; countProp: string; timeProp: string }
  | { kind: 'csv-url'; url: string }
  | { kind: 'csv-file'; fileName: string }

export interface Place {
  name: string
  lon: number
  lat: number
  /** a borough- or city-scale name, used only when no finer one is near */
  coarse?: boolean
}

export interface Dataset {
  name: string
  /** what one count means, plural: "complaints", "reports", "rows" */
  unit: string
  /** caption for the time span the counts cover, e.g. "across 2013–15" */
  span?: string
  source: DatasetSource
  /** [west, south, east, north] */
  bounds: [number, number, number, number]
  bucketSeconds: number
  nBuckets: number
  locLon: Float64Array
  locLat: Float64Array
  /** Web Mercator, 0..1 */
  locX: Float64Array
  locY: Float64Array
  offsets: Uint32Array
  rowLoc: Uint32Array
  rowN: Uint32Array
  /** total count per bucket */
  totals: Float64Array
  total: number
  places?: Place[]
}

export function mercX(lon: number) {
  return (lon + 180) / 360
}
export function mercY(lat: number) {
  const s = Math.sin((lat * Math.PI) / 180)
  return 0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)
}
export function lonFromX(x: number) {
  return x * 360 - 180
}
export function latFromY(y: number) {
  return (Math.atan(Math.sinh(Math.PI * (1 - 2 * y))) * 180) / Math.PI
}

export function emptyRaw(capacity: number): RawRows {
  return {
    lon: new Float64Array(capacity),
    lat: new Float64Array(capacity),
    t: new Float64Array(capacity),
    n: new Float64Array(capacity),
    length: 0,
  }
}

export function pushRaw(r: RawRows, lon: number, lat: number, t: number, n: number): RawRows {
  if (r.length === r.lon.length) {
    const grown = emptyRaw(Math.max(1024, r.length * 2))
    grown.lon.set(r.lon)
    grown.lat.set(r.lat)
    grown.t.set(r.t)
    grown.n.set(r.n)
    grown.length = r.length
    r = grown
  }
  const i = r.length
  r.lon[i] = lon
  r.lat[i] = lat
  r.t[i] = t
  r.n[i] = n
  r.length++
  return r
}

type Meta = Pick<Dataset, 'name' | 'unit' | 'source'> & Partial<Pick<Dataset, 'span' | 'places'>>

/**
 * Indexes raw rows by time bucket. Rows at the same location in the same
 * bucket are merged. The bucket is one minute unless any row carries seconds.
 */
export function buildDataset(raw: RawRows, meta: Meta): Dataset {
  const N = raw.length
  let bucketSeconds = 60
  for (let i = 0; i < N; i++) {
    if (wrap(raw.t[i]) % 60 !== 0) {
      bucketSeconds = 1
      break
    }
  }
  const nBuckets = DAY / bucketSeconds

  // locations
  const locIndex = new Map<string, number>()
  const locOf = new Uint32Array(N)
  const lonList: number[] = []
  const latList: number[] = []
  for (let i = 0; i < N; i++) {
    const key = `${raw.lon[i].toFixed(6)},${raw.lat[i].toFixed(6)}`
    let li = locIndex.get(key)
    if (li === undefined) {
      li = lonList.length
      locIndex.set(key, li)
      lonList.push(raw.lon[i])
      latList.push(raw.lat[i])
    }
    locOf[i] = li
  }

  // counting sort by bucket
  const bucketOf = new Uint32Array(N)
  const counts = new Uint32Array(nBuckets + 1)
  for (let i = 0; i < N; i++) {
    const b = Math.floor(wrap(raw.t[i]) / bucketSeconds)
    bucketOf[i] = b
    counts[b + 1]++
  }
  for (let b = 0; b < nBuckets; b++) counts[b + 1] += counts[b]
  const order = new Uint32Array(N)
  const cursor = counts.slice()
  for (let i = 0; i < N; i++) order[cursor[bucketOf[i]]++] = i

  // merge duplicate locations inside each bucket
  const offsets = new Uint32Array(nBuckets + 1)
  const rowLoc = new Uint32Array(N)
  const rowN = new Uint32Array(N)
  const totals = new Float64Array(nBuckets)
  let w = 0
  const acc = new Map<number, number>()
  for (let b = 0; b < nBuckets; b++) {
    offsets[b] = w
    acc.clear()
    for (let k = counts[b]; k < counts[b + 1]; k++) {
      const i = order[k]
      const n = Math.max(1, Math.round(raw.n[i]))
      acc.set(locOf[i], (acc.get(locOf[i]) ?? 0) + n)
    }
    const locs = [...acc.keys()].sort((a, c) => a - c)
    for (const l of locs) {
      const n = acc.get(l)!
      rowLoc[w] = l
      rowN[w] = n
      totals[b] += n
      w++
    }
  }
  offsets[nBuckets] = w

  return finishDataset({
    ...meta,
    bucketSeconds,
    nBuckets,
    locLon: Float64Array.from(lonList),
    locLat: Float64Array.from(latList),
    offsets,
    rowLoc: rowLoc.slice(0, w),
    rowN: rowN.slice(0, w),
    totals,
  })
}

/** Fills the derived fields (projection, bounds, totals sum). */
export function finishDataset(
  d: Omit<Dataset, 'locX' | 'locY' | 'bounds' | 'total'> & { bounds?: Dataset['bounds'] },
): Dataset {
  const L = d.locLon.length
  const locX = new Float64Array(L)
  const locY = new Float64Array(L)
  let w = Infinity, s = Infinity, e = -Infinity, n = -Infinity
  for (let i = 0; i < L; i++) {
    const lon = d.locLon[i]
    const lat = d.locLat[i]
    locX[i] = mercX(lon)
    locY[i] = mercY(lat)
    if (lon < w) w = lon
    if (lon > e) e = lon
    if (lat < s) s = lat
    if (lat > n) n = lat
  }
  let total = 0
  for (let b = 0; b < d.nBuckets; b++) total += d.totals[b]
  const bounds: Dataset['bounds'] = d.bounds ?? (L ? [w, s, e, n] : [-74.26, 40.49, -73.7, 40.92])
  return { ...d, locX, locY, bounds, total }
}

export interface Pin {
  loc: number
  n: number
}

/** Pins in the window [t, t + step), merged per location. */
export function windowPins(d: Dataset, t: number, step: number): Pin[] {
  const first = Math.floor(wrap(t) / d.bucketSeconds)
  const count = Math.max(1, Math.round(step / d.bucketSeconds))
  if (count === 1) {
    const out: Pin[] = []
    for (let k = d.offsets[first]; k < d.offsets[first + 1]; k++) out.push({ loc: d.rowLoc[k], n: d.rowN[k] })
    return out
  }
  const acc = new Map<number, number>()
  for (let j = 0; j < count; j++) {
    const b = (first + j) % d.nBuckets
    for (let k = d.offsets[b]; k < d.offsets[b + 1]; k++) {
      acc.set(d.rowLoc[k], (acc.get(d.rowLoc[k]) ?? 0) + d.rowN[k])
    }
  }
  const out: Pin[] = []
  acc.forEach((n, loc) => out.push({ loc, n }))
  return out
}

export function windowTotal(d: Dataset, t: number, span: number) {
  const first = Math.floor(wrap(t) / d.bucketSeconds)
  const count = Math.max(1, Math.round(span / d.bucketSeconds))
  let s = 0
  for (let j = 0; j < count; j++) s += d.totals[(first + j) % d.nBuckets]
  return s
}

/** Sums of `totals` into `bins` equal slices of the day. */
export function dayBins(d: Dataset, bins: number) {
  const out = new Float64Array(bins)
  const per = d.nBuckets / bins
  for (let b = 0; b < d.nBuckets; b++) out[Math.min(bins - 1, Math.floor(b / per))] += d.totals[b]
  return out
}

/** First non-empty bucket at or after t (wrapping), or null when the dataset is empty. */
export function nextBusy(d: Dataset, t: number): number | null {
  const start = Math.floor(wrap(t) / d.bucketSeconds)
  for (let j = 1; j <= d.nBuckets; j++) {
    const b = (start + j) % d.nBuckets
    if (d.totals[b] > 0) return b * d.bucketSeconds
  }
  return null
}

/** Pin size step for a per-location count: 1 · 2–4 · 5–9 · 10–24 · 25+ */
export const PIN_STEPS = ['1', '2–4', '5–9', '10–24', '25+'] as const
export function pinStep(n: number) {
  return n < 2 ? 0 : n < 5 ? 1 : n < 10 ? 2 : n < 25 ? 3 : 4
}
