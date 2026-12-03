import type { DatasetSource } from './dataset.ts'
import { parseTimeOfDay } from './time.ts'

export interface ShareState {
  source?: DatasetSource
  t?: number
  step?: number
  view?: { lat: number; lon: number; zoom: number }
}

const sec = (t: number) => {
  const h = Math.floor(t / 3600)
  const m = Math.floor((t % 3600) / 60)
  const s = Math.floor(t % 60)
  return `${String(h).padStart(2, '0')}${String(m).padStart(2, '0')}${s ? String(s).padStart(2, '0') : ''}`
}

/** Everything a shared map needs lives in the URL hash; there is no server. */
export function encodeShare(s: ShareState) {
  const p = new URLSearchParams()
  const src = s.source
  if (src?.kind === 'example') p.set('data', src.id)
  if (src?.kind === 'csv-url') {
    p.set('data', 'csv')
    p.set('url', src.url)
  }
  if (src?.kind === 'tileset') {
    p.set('data', 'tileset')
    p.set('tileset', src.tileset)
    p.set('layer', src.sourceLayer)
    if (src.countProp) p.set('count', src.countProp)
    if (src.timeProp && src.timeProp !== 'time') p.set('timefield', src.timeProp)
    p.set('token', src.token)
  }
  if (s.t !== undefined) p.set('t', sec(s.t))
  if (s.step) p.set('step', String(s.step))
  if (s.view) p.set('at', `${s.view.lat.toFixed(4)},${s.view.lon.toFixed(4)},${s.view.zoom.toFixed(1)}`)
  return p.toString()
}

export function decodeShare(hash: string): ShareState {
  const p = new URLSearchParams(hash.replace(/^#/, ''))
  const out: ShareState = {}
  const data = p.get('data')
  if (data === 'csv' && p.get('url')) out.source = { kind: 'csv-url', url: p.get('url')! }
  else if (data === 'tileset' && p.get('tileset') && p.get('token'))
    out.source = {
      kind: 'tileset',
      token: p.get('token')!,
      tileset: p.get('tileset')!,
      sourceLayer: p.get('layer') ?? '',
      countProp: p.get('count') ?? '',
      timeProp: p.get('timefield') ?? 'time',
    }
  else if (data) out.source = { kind: 'example', id: data }
  const t = p.get('t')
  if (t && /^\d{4}(\d{2})?$/.test(t)) out.t = parseTimeOfDay(`${t.slice(0, 2)}:${t.slice(2, 4)}:${t.slice(4, 6) || '00'}`) ?? undefined
  const step = Number(p.get('step'))
  if (step > 0) out.step = step
  const at = p.get('at')?.split(',').map(Number)
  if (at?.length === 3 && at.every(Number.isFinite)) out.view = { lat: at[0], lon: at[1], zoom: at[2] }
  return out
}
