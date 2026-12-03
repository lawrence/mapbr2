/**
 * Rebuilds the bundled NYPD example from the original mapbR Mapbox tileset.
 *   NYPD_MAPBOX_TOKEN=pk.… node scripts/build-example.ts
 * Writes public/data/nypd-complaints-2013-15.mpbr.gz
 */
import fs from 'node:fs'
import path from 'node:path'
import zlib from 'node:zlib'
import { encodeDataset } from '../src/lib/binary.ts'
import { buildDataset } from '../src/lib/dataset.ts'
import { NYPD_TILESET } from '../src/lib/examples.ts'
import { loadTilesetRows } from '../src/lib/tileset.ts'

const out = path.resolve(import.meta.dirname, '../public/data/nypd-complaints-2013-15.mpbr.gz')
const token = process.env.NYPD_MAPBOX_TOKEN ?? NYPD_TILESET.token
if (!token) throw new Error('Set NYPD_MAPBOX_TOKEN to a Mapbox public token that can read the tileset.')
const started = Date.now()
const { rows, skipped } = await loadTilesetRows({ ...NYPD_TILESET, token }, (done, total) => {
  process.stdout.write(`\rtiles ${done}/${total}`)
})
process.stdout.write('\n')
const ds = buildDataset(rows, { name: 'NYPD complaints, 2013–15', unit: 'complaints', source: { kind: 'example', id: 'nypd' } })
const bin = encodeDataset(ds)
const gz = zlib.gzipSync(bin, { level: 9 })
fs.mkdirSync(path.dirname(out), { recursive: true })
fs.writeFileSync(out, gz)
console.log({
  rows: rows.length,
  skipped,
  locations: ds.locLon.length,
  indexedRows: ds.rowLoc.length,
  total: ds.total,
  bucketSeconds: ds.bucketSeconds,
  rawBytes: bin.length,
  gzipBytes: gz.length,
  seconds: (Date.now() - started) / 1000,
})
