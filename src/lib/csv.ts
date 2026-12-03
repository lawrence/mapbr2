import Papa from 'papaparse'
import { emptyRaw, pushRaw, type RawRows } from './dataset.ts'
import { parseTimeOfDay } from './time.ts'

const LAT = ['lat', 'latitude', 'y']
const LON = ['lon', 'lng', 'long', 'longitude', 'x']
const TIME = ['time', 'timestamp', 'datetime', 'date_time', 'time_of_day', 'cmplnt_fr_tm']
const COUNT = ['count', 'occ', 'n', 'value', 'occurrences', 'total']

export interface CsvResult {
  rows: RawRows
  read: number
  skipped: number
  columns: { lat: string; lon: string; time: string; count: string | null }
}

export class CsvError extends Error {}

function pick(fields: string[], names: string[]) {
  const lower = fields.map((f) => f.trim().toLowerCase())
  for (const n of names) {
    const i = lower.indexOf(n)
    if (i >= 0) return fields[i]
  }
  return null
}

/** Parses a lat/lon/time CSV entirely in the browser. */
export function parseCsv(input: File | string): Promise<CsvResult> {
  return new Promise((resolve, reject) => {
    let rows = emptyRaw(1 << 14)
    let read = 0
    let skipped = 0
    let cols: CsvResult['columns'] | null = null
    Papa.parse<Record<string, string>>(input, {
      header: true,
      skipEmptyLines: true,
      chunk: (res, parser) => {
        if (!cols) {
          const fields = res.meta.fields ?? []
          const lat = pick(fields, LAT)
          const lon = pick(fields, LON)
          const time = pick(fields, TIME)
          if (!lat || !lon || !time) {
            parser.abort()
            const missing = [!lat && 'lat', !lon && 'lon', !time && 'time'].filter(Boolean).join(', ')
            reject(new CsvError(`The CSV needs ${missing} column${missing.includes(',') ? 's' : ''}. Found: ${fields.join(', ') || 'no header row'}.`))
            return
          }
          cols = { lat, lon, time, count: pick(fields, COUNT) }
        }
        for (const r of res.data) {
          read++
          const lat = Number(r[cols.lat])
          const lon = Number(r[cols.lon])
          const t = parseTimeOfDay(r[cols.time])
          const n = cols.count ? Number(r[cols.count]) : 1
          if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 85 || Math.abs(lon) > 180 || t === null) {
            skipped++
            continue
          }
          rows = pushRaw(rows, lon, lat, t, Number.isFinite(n) && n > 0 ? n : 1)
        }
      },
      complete: () => {
        if (!cols) return
        if (!rows.length) reject(new CsvError(`None of the ${read.toLocaleString()} rows had a usable lat, lon and time.`))
        else resolve({ rows, read, skipped, columns: cols })
      },
      error: (err: Error) => reject(new CsvError(err.message)),
    })
  })
}

export async function fetchCsv(url: string): Promise<CsvResult> {
  let res: Response
  try {
    res = await fetch(url)
  } catch {
    throw new CsvError('That URL could not be reached. The host must allow cross-origin requests (GitHub raw files and gists do).')
  }
  if (!res.ok) throw new CsvError(`That URL answered with HTTP ${res.status}.`)
  return parseCsv(await res.text())
}
