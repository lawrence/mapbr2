/**
 * Writes public/sample-nypd-1800.csv: a small slice of the example (18:00–18:59,
 * Manhattan below 59th Street) in the CSV shape mapbR reads.
 *   node scripts/build-sample.ts
 */
import fs from 'node:fs'
import path from 'node:path'
import zlib from 'node:zlib'
import { decodeDataset } from '../src/lib/binary.ts'
import { hhmmss } from '../src/lib/time.ts'

const root = path.resolve(import.meta.dirname, '..')
const gz = fs.readFileSync(path.join(root, 'public/data/nypd-complaints-2013-15.mpbr.gz'))
const d = decodeDataset(new Uint8Array(zlib.gunzipSync(gz)), { name: 'nypd', unit: 'complaints', source: { kind: 'example', id: 'nypd' } })
const lines = ['lat,lon,time,count']
for (let b = 18 * 60; b < 19 * 60; b++) {
  for (let k = d.offsets[b]; k < d.offsets[b + 1]; k++) {
    const l = d.rowLoc[k]
    const lat = d.locLat[l]
    const lon = d.locLon[l]
    if (lat < 40.70 || lat > 40.765 || lon < -74.02 || lon > -73.96) continue
    lines.push(`${lat.toFixed(5)},${lon.toFixed(5)},${hhmmss(b * 60)},${d.rowN[k]}`)
  }
}
fs.writeFileSync(path.join(root, 'public/sample-nypd-1800.csv'), lines.join('\n') + '\n')
console.log(`${lines.length - 1} rows`)
