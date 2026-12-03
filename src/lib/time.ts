export const DAY = 86400

export const pad2 = (n: number) => String(n).padStart(2, '0')

export function wrap(t: number) {
  return ((t % DAY) + DAY) % DAY
}

/**
 * Reads the time of day from "HH:MM", "HH:MM:SS", "6:40 pm", or any datetime
 * string that contains a clock time ("2015-03-01T18:40:00"). Returns seconds
 * since midnight, or null when no valid clock time is present.
 */
export function parseTimeOfDay(raw: unknown): number | null {
  if (raw == null) return null
  const s = String(raw).trim()
  const m = s.match(/(\d{1,2}):(\d{2})(?::(\d{2}))?(?:\.\d+)?\s*([AaPp])?\.?[Mm]?\.?/)
  if (!m) return null
  let h = Number(m[1])
  const min = Number(m[2])
  const sec = m[3] ? Number(m[3]) : 0
  if (m[4]) {
    const pm = m[4].toLowerCase() === 'p'
    if (h === 12) h = 0
    if (pm) h += 12
  }
  if (h > 24 || min > 59 || sec > 59) return null
  return wrap(h * 3600 + min * 60 + sec)
}

/** 18:40 */
export function hhmm(t: number) {
  const w = wrap(Math.floor(t))
  return `${pad2(Math.floor(w / 3600))}:${pad2(Math.floor((w % 3600) / 60))}`
}

/** 18:40:05 */
export function hhmmss(t: number) {
  const w = wrap(Math.floor(t))
  return `${hhmm(w)}:${pad2(w % 60)}`
}

/** 6:40 pm */
export function clock12(t: number) {
  const w = wrap(Math.floor(t))
  const h = Math.floor(w / 3600)
  const m = Math.floor((w % 3600) / 60)
  const suffix = h < 12 ? 'am' : 'pm'
  const h12 = h % 12 === 0 ? 12 : h % 12
  return `${h12}:${pad2(m)} ${suffix}`
}

/** Label for the window [t, t+step): "18:40" for a single bucket, "18:40–18:44" otherwise. */
export function windowLabel(t: number, step: number, bucketSeconds: number) {
  const fmt = bucketSeconds < 60 ? hhmmss : hhmm
  if (step <= bucketSeconds) return fmt(t)
  return `${fmt(t)}–${fmt(t + step - bucketSeconds)}`
}

export function stepLabel(step: number) {
  if (step < 60) return `${step} s`
  if (step < 3600) return `${step / 60} min`
  return `${step / 3600} h`
}

export function nowSecondsLocal() {
  const d = new Date()
  return d.getHours() * 3600 + d.getMinutes() * 60 + d.getSeconds()
}
