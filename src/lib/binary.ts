import { finishDataset, type Dataset } from './dataset.ts'
import { DAY } from './time.ts'

/*
 * .mpbr — compact dataset file.
 *   'MPBR' | u8 version | 3 reserved | u32 bucketSeconds | u32 nLocs | u32 nRows
 *   f64 west, south, east, north
 *   nLocs × (u16 x, u16 y) quantised inside the bounds
 *   varint stream: per bucket → rowCount, then rowCount × (locDelta, count)
 */
const MAGIC = 0x5242504d // 'MPBR' little-endian

class Writer {
  buf = new Uint8Array(1 << 20)
  len = 0
  ensure(n: number) {
    if (this.len + n <= this.buf.length) return
    let size = this.buf.length * 2
    while (size < this.len + n) size *= 2
    const next = new Uint8Array(size)
    next.set(this.buf.subarray(0, this.len))
    this.buf = next
  }
  bytes(b: Uint8Array) {
    this.ensure(b.length)
    this.buf.set(b, this.len)
    this.len += b.length
  }
  varint(v: number) {
    this.ensure(10)
    while (v >= 0x80) {
      this.buf[this.len++] = (v & 0x7f) | 0x80
      v = Math.floor(v / 128)
    }
    this.buf[this.len++] = v
  }
}

export function encodeDataset(d: Dataset): Uint8Array {
  const [w, s, e, n] = d.bounds
  const L = d.locLon.length
  const head = new ArrayBuffer(52)
  const dv = new DataView(head)
  dv.setUint32(0, MAGIC, true)
  dv.setUint8(4, 1)
  dv.setUint32(8, d.bucketSeconds, true)
  dv.setUint32(12, L, true)
  dv.setUint32(16, d.rowLoc.length, true)
  dv.setFloat64(20, w, true)
  dv.setFloat64(28, s, true)
  dv.setFloat64(36, e, true)
  dv.setFloat64(44, n, true)
  const out = new Writer()
  out.bytes(new Uint8Array(head))
  const q = new Uint16Array(L * 2)
  for (let i = 0; i < L; i++) {
    q[i * 2] = Math.round(((d.locLon[i] - w) / (e - w || 1)) * 65535)
    q[i * 2 + 1] = Math.round(((d.locLat[i] - s) / (n - s || 1)) * 65535)
  }
  out.bytes(new Uint8Array(q.buffer))
  for (let b = 0; b < d.nBuckets; b++) {
    const a = d.offsets[b]
    const z = d.offsets[b + 1]
    out.varint(z - a)
    let prev = 0
    for (let k = a; k < z; k++) {
      out.varint(d.rowLoc[k] - prev)
      prev = d.rowLoc[k]
      out.varint(d.rowN[k])
    }
  }
  return out.buf.slice(0, out.len)
}

export function decodeDataset(
  bytes: Uint8Array,
  meta: Pick<Dataset, 'name' | 'unit' | 'source'> & Partial<Pick<Dataset, 'span' | 'places'>>,
): Dataset {
  const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  if (dv.getUint32(0, true) !== MAGIC) throw new Error('Not a mapbR dataset file')
  const bucketSeconds = dv.getUint32(8, true)
  const L = dv.getUint32(12, true)
  const R = dv.getUint32(16, true)
  const w = dv.getFloat64(20, true)
  const s = dv.getFloat64(28, true)
  const e = dv.getFloat64(36, true)
  const n = dv.getFloat64(44, true)
  const locLon = new Float64Array(L)
  const locLat = new Float64Array(L)
  let p = 52
  for (let i = 0; i < L; i++) {
    locLon[i] = w + (dv.getUint16(p, true) / 65535) * (e - w)
    locLat[i] = s + (dv.getUint16(p + 2, true) / 65535) * (n - s)
    p += 4
  }
  const nBuckets = DAY / bucketSeconds
  const offsets = new Uint32Array(nBuckets + 1)
  const rowLoc = new Uint32Array(R)
  const rowN = new Uint32Array(R)
  const totals = new Float64Array(nBuckets)
  const read = () => {
    let v = 0
    let mul = 1
    let byte: number
    do {
      byte = bytes[p++]
      v += (byte & 0x7f) * mul
      mul *= 128
    } while (byte & 0x80)
    return v
  }
  let k = 0
  for (let b = 0; b < nBuckets; b++) {
    offsets[b] = k
    const count = read()
    let loc = 0
    for (let j = 0; j < count; j++) {
      loc += read()
      const c = read()
      rowLoc[k] = loc
      rowN[k] = c
      totals[b] += c
      k++
    }
  }
  offsets[nBuckets] = k
  return finishDataset({ ...meta, bucketSeconds, nBuckets, locLon, locLat, offsets, rowLoc, rowN, totals, bounds: [w, s, e, n] })
}

/** Fetches a .mpbr or .mpbr.gz file, reporting compressed bytes received. */
export async function fetchDatasetBytes(url: string, onProgress?: (loaded: number, total: number) => void): Promise<Uint8Array> {
  const res = await fetch(url)
  if (!res.ok) throw new Error(`The example data did not load (HTTP ${res.status}).`)
  const total = Number(res.headers.get('content-length') ?? 0)
  const reader = res.body?.getReader()
  let bytes: Uint8Array
  if (!reader) {
    bytes = new Uint8Array(await res.arrayBuffer())
  } else {
    const chunks: Uint8Array[] = []
    let loaded = 0
    for (;;) {
      const { done, value } = await reader.read()
      if (done) break
      chunks.push(value)
      loaded += value.length
      onProgress?.(loaded, total)
    }
    bytes = new Uint8Array(loaded)
    let o = 0
    for (const c of chunks) {
      bytes.set(c, o)
      o += c.length
    }
  }
  // Some hosts send .gz with Content-Encoding (already inflated); others send raw gzip.
  if (bytes[0] === 0x1f && bytes[1] === 0x8b) {
    const stream = new Blob([bytes as BlobPart]).stream().pipeThrough(new DecompressionStream('gzip'))
    bytes = new Uint8Array(await new Response(stream).arrayBuffer())
  }
  return bytes
}
