import type { Map as MLMap } from 'maplibre-gl'
import { mercX, mercY, pinStep, windowPins, type Dataset, type Pin, type Place } from '@/lib/dataset'
import { colLetter, type AtlasGrid } from '@/lib/grid'
import { wrap } from '@/lib/time'

export const PIN_FILL = ['#FFFFFF', '#F4C430', '#F08A24', '#D62828', '#8E1116'] as const
export const PIN_R = [3, 4.2, 5.6, 7.2, 9.2] as const
const INK = '#1A1A1A'
const HOLE = '43,38,24'
const HOLE_ALPHA = [0.6, 0.48, 0.38, 0.29, 0.21, 0.14]
const MARGIN = 18
const LIFT = 11

interface LivePin extends Pin {
  x: number
  y: number
  step: number
  delay: number
}

export interface PickedPin {
  pin: Pin
  x: number
  y: number
}

const easeOut = (p: number) => 1 - (1 - p) ** 3

/**
 * Draws pins, pinholes and the atlas grid on a canvas laid over the map.
 * Positions are computed from Web Mercator directly (the map never rotates or
 * tilts), so tens of thousands of pinholes redraw cheaply while panning.
 */
export class PinLayer {
  private canvas: HTMLCanvasElement
  private ctx: CanvasRenderingContext2D
  private map: MLMap
  private data: Dataset | null = null
  private grid: AtlasGrid | null = null
  private pins: LivePin[] = []
  private holes = { x: new Float64Array(0), y: new Float64Array(0), band: new Uint8Array(0), length: 0 }
  private bornAt = 0
  private dropMs = 260
  private animating = false
  private frame = 0
  private ro: ResizeObserver
  private hovered: LivePin | null = null
  private shadowSprites: HTMLCanvasElement[] = []
  private spriteScale = 0
  private districts: { name: string; x: number; y: number }[] = []
  reducedMotion = false

  constructor(map: MLMap, container: HTMLElement) {
    this.map = map
    this.canvas = document.createElement('canvas')
    this.canvas.className = 'pin-layer'
    this.canvas.setAttribute('aria-hidden', 'true')
    container.appendChild(this.canvas)
    this.ctx = this.canvas.getContext('2d')!
    this.ro = new ResizeObserver(() => this.resize())
    this.ro.observe(container)
    this.resize()
    map.on('move', this.request)
    map.on('resize', this.request)
    document.fonts?.load('condensed 700 20px "Archivo Variable"').then(this.request, () => {})
  }

  destroy() {
    this.ro.disconnect()
    this.map.off('move', this.request)
    this.map.off('resize', this.request)
    cancelAnimationFrame(this.frame)
    this.canvas.remove()
  }

  /** Borough and district names, lettered above the pins so the wall never breaks them. */
  setDistricts(list: Place[]) {
    this.districts = list.map((p) => ({ name: p.name.toUpperCase(), x: mercX(p.lon), y: mercY(p.lat) }))
    this.request()
  }

  /** Swaps the atlas grid (e.g. when square names arrive) without re-pinning. */
  setGrid(grid: AtlasGrid | null) {
    this.grid = grid
    this.request()
  }

  setData(d: Dataset | null, grid: AtlasGrid | null) {
    this.data = d
    this.grid = grid
    this.pins = []
    this.holes.length = 0
    this.request()
  }

  /**
   * Shows the window [t, t+step). `drop` animates the arriving pins; `stagger`
   * spreads their landing (used for the first pinning of the wall).
   */
  setWindow(t: number, step: number, opts: { dropMs?: number; stagger?: number; trail?: number } = {}) {
    const d = this.data
    if (!d) return
    const pins = windowPins(d, t, step)
    pins.sort((a, b) => a.n - b.n)
    const stagger = this.reducedMotion ? 0 : (opts.stagger ?? 70)
    this.pins = pins.map((p) => ({
      ...p,
      x: d.locX[p.loc],
      y: d.locY[p.loc],
      step: pinStep(p.n),
      delay: stagger ? ((p.loc * 2654435761) % 1000) / 1000 * stagger : 0,
    }))
    this.hovered = null
    this.collectHoles(t, opts.trail ?? 3600)
    this.dropMs = this.reducedMotion ? 0 : (opts.dropMs ?? 260)
    this.bornAt = performance.now()
    this.animating = this.dropMs > 0
    this.request()
  }

  /** Pinholes: every location pinned during the trail before t, banded by age. */
  private collectHoles(t: number, trail: number) {
    const d = this.data!
    const bs = d.bucketSeconds
    const end = Math.floor(wrap(t) / bs)
    const span = Math.max(1, Math.round(trail / bs))
    let total = 0
    for (let j = 1; j <= span; j++) {
      const b = (end - j + d.nBuckets) % d.nBuckets
      total += d.offsets[b + 1] - d.offsets[b]
    }
    const cap = 60000
    const keepEvery = Math.max(1, Math.ceil(total / cap))
    const x = new Float64Array(Math.ceil(total / keepEvery) + 1)
    const y = new Float64Array(x.length)
    const band = new Uint8Array(x.length)
    let k = 0
    let seen = 0
    for (let j = span; j >= 1; j--) {
      const b = (end - j + d.nBuckets) % d.nBuckets
      const age = Math.min(HOLE_ALPHA.length - 1, Math.floor(((j - 1) / span) * HOLE_ALPHA.length))
      for (let r = d.offsets[b]; r < d.offsets[b + 1]; r++) {
        if (seen++ % keepEvery) continue
        const l = d.rowLoc[r]
        x[k] = d.locX[l]
        y[k] = d.locY[l]
        band[k] = age
        k++
      }
    }
    this.holes = { x, y, band, length: k }
  }

  pick(px: number, py: number): PickedPin | null {
    const v = this.view()
    let best: LivePin | null = null
    let bestD = Infinity
    for (const p of this.pins) {
      const sx = p.x * v.ws - v.cx
      const sy = p.y * v.ws - v.cy
      const r = PIN_R[p.step] * v.scale + 5
      const dd = (sx - px) ** 2 + (sy - py) ** 2
      if (dd < r * r && dd <= bestD) {
        bestD = dd
        best = p
      }
    }
    if (best !== this.hovered) {
      this.hovered = best
      this.request()
    }
    return best ? { pin: { loc: best.loc, n: best.n }, x: best.x * v.ws - v.cx, y: best.y * v.ws - v.cy } : null
  }

  clearPick() {
    if (this.hovered) {
      this.hovered = null
      this.request()
    }
  }

  request = () => {
    if (this.frame) return
    this.frame = requestAnimationFrame(() => {
      this.frame = 0
      this.draw()
    })
  }

  private resize() {
    const dpr = Math.min(2, window.devicePixelRatio || 1)
    const w = this.canvas.parentElement!.clientWidth
    const h = this.canvas.parentElement!.clientHeight
    this.canvas.width = Math.round(w * dpr)
    this.canvas.height = Math.round(h * dpr)
    this.canvas.style.width = `${w}px`
    this.canvas.style.height = `${h}px`
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    this.request()
  }

  private view() {
    const c = this.map.getCenter()
    const z = this.map.getZoom()
    const ws = 512 * 2 ** z
    const w = this.canvas.clientWidth
    const h = this.canvas.clientHeight
    return {
      ws,
      w,
      h,
      cx: mercX(c.lng) * ws - w / 2,
      cy: mercY(c.lat) * ws - h / 2,
      scale: Math.min(2.4, Math.max(0.55, 2 ** ((z - 12) * 0.5))),
    }
  }

  private shadow(step: number, scale: number) {
    if (Math.abs(scale - this.spriteScale) > 0.04 || !this.shadowSprites.length) {
      this.spriteScale = scale
      const dpr = Math.min(2, window.devicePixelRatio || 1)
      this.shadowSprites = PIN_R.map((r0) => {
        const r = r0 * scale
        const size = Math.ceil((r + 4) * 2 * dpr)
        const c = document.createElement('canvas')
        c.width = c.height = size
        const g = c.getContext('2d')!
        g.scale(dpr, dpr)
        g.filter = 'blur(1.2px)'
        g.fillStyle = 'rgba(59,47,18,0.42)'
        g.beginPath()
        g.arc(size / dpr / 2, size / dpr / 2, r, 0, Math.PI * 2)
        g.fill()
        return c
      })
    }
    return this.shadowSprites[step]
  }

  private draw() {
    const ctx = this.ctx
    const v = this.view()
    ctx.clearRect(0, 0, v.w, v.h)
    if (!this.data) return
    this.drawGrid(v)

    // pinholes
    const H = this.holes
    for (let band = HOLE_ALPHA.length - 1; band >= 0; band--) {
      ctx.fillStyle = `rgba(${HOLE},${HOLE_ALPHA[band]})`
      for (let i = 0; i < H.length; i++) {
        if (H.band[i] !== band) continue
        const sx = H.x[i] * v.ws - v.cx
        const sy = H.y[i] * v.ws - v.cy
        if (sx < -2 || sy < -2 || sx > v.w + 2 || sy > v.h + 2) continue
        ctx.fillRect(sx - 0.75, sy - 0.75, 1.5, 1.5)
      }
    }

    // pins
    const now = performance.now()
    let pending = false
    ctx.lineWidth = 1
    ctx.strokeStyle = INK
    const dpr = Math.min(2, window.devicePixelRatio || 1)
    for (const p of this.pins) {
      const sx = p.x * v.ws - v.cx
      const sy = p.y * v.ws - v.cy
      const r = PIN_R[p.step] * v.scale
      if (sx < -r - 6 || sy < -r - 6 || sx > v.w + r + 6 || sy > v.h + r + 6) continue
      let e = 1
      if (this.dropMs > 0) {
        const prog = (now - this.bornAt - p.delay) / this.dropMs
        if (prog < 1) pending = true
        if (prog <= 0) continue
        e = easeOut(Math.min(1, prog))
      }
      const lift = LIFT * (1 - e)
      const sh = this.shadow(p.step, v.scale)
      const half = sh.width / dpr / 2
      ctx.globalAlpha = 0.35 + 0.65 * e
      ctx.drawImage(sh, sx - half + 1.2 + lift * 0.35, sy - half + 2 + lift * 0.55, sh.width / dpr, sh.height / dpr)
      ctx.globalAlpha = Math.min(1, e * 2.2)
      ctx.fillStyle = PIN_FILL[p.step]
      ctx.beginPath()
      ctx.arc(sx, sy - lift, r, 0, Math.PI * 2)
      ctx.fill()
      ctx.stroke()
      ctx.globalAlpha = 1
    }

    if (this.hovered) {
      const p = this.hovered
      const sx = p.x * v.ws - v.cx
      const sy = p.y * v.ws - v.cy
      ctx.lineWidth = 1.5
      ctx.beginPath()
      ctx.arc(sx, sy, PIN_R[p.step] * v.scale + 4, 0, Math.PI * 2)
      ctx.stroke()
    }

    this.drawDistricts(v)
    this.drawMargins(v)
    if (pending && this.animating) this.request()
    else this.animating = false
  }

  /** Large, widely tracked district lettering with a land-coloured halo, skipping collisions. */
  private drawDistricts(v: ReturnType<PinLayer['view']>) {
    const z = this.map.getZoom()
    if (!this.districts.length || z > 15) return
    const size = Math.round(Math.min(22, Math.max(13, 15 + ((z - 10) * 7) / 3)))
    const track = size * 0.42
    const ctx = this.ctx as CanvasRenderingContext2D & { fontStretch?: string }
    ctx.save()
    ctx.font = `condensed 700 ${size}px "Archivo Variable", Archivo, sans-serif`
    if ('fontStretch' in ctx) ctx.fontStretch = 'condensed'
    ctx.textAlign = 'left'
    ctx.textBaseline = 'middle'
    ctx.lineJoin = 'round'
    ctx.lineWidth = 4.5
    ctx.strokeStyle = 'rgba(242,231,174,0.92)'
    ctx.fillStyle = '#3A3325'
    // Overlays on the map (time card, zoom buttons) mark themselves data-map-obstacle;
    // a label that would land under one is dropped rather than cut.
    const cr = this.canvas.getBoundingClientRect()
    const root = this.canvas.closest('[data-map-root]') ?? document
    const placed: number[][] = [...root.querySelectorAll<HTMLElement>('[data-map-obstacle]')]
      .filter((el) => el.getClientRects().length > 0)
      .map((el) => {
        const r = el.getBoundingClientRect()
        return [r.left - cr.left, r.top - cr.top, r.right - cr.left, r.bottom - cr.top]
      })
    for (const d of this.districts) {
      const sx = d.x * v.ws - v.cx
      const sy = d.y * v.ws - v.cy
      const chars = [...d.name]
      const widths = chars.map((ch) => ctx.measureText(ch).width)
      const w = widths.reduce((a, b) => a + b, 0) + track * (chars.length - 1)
      const x0 = sx - w / 2
      const box = [x0 - 4, sy - size / 2 - 3, x0 + w + 4, sy + size / 2 + 3]
      // whole labels only: one that would run off the map or under the margin index is dropped
      if (box[0] < MARGIN + 2 || box[2] > v.w - 2 || box[1] < MARGIN + 2 || box[3] > v.h - 2) continue
      if (placed.some((b) => b[0] < box[2] && b[2] > box[0] && b[1] < box[3] && b[3] > box[1])) continue
      placed.push(box)
      for (const fill of [false, true]) {
        let x = x0
        chars.forEach((ch, i) => {
          if (fill) ctx.fillText(ch, x, sy)
          else ctx.strokeText(ch, x, sy)
          x += widths[i] + track
        })
      }
    }
    ctx.restore()
  }

  private drawGrid(v: ReturnType<PinLayer['view']>) {
    const g = this.grid
    if (!g) return
    const ctx = this.ctx
    const X0 = g.x0 * v.ws - v.cx
    const X1 = g.x1 * v.ws - v.cx
    const Y0 = g.y0 * v.ws - v.cy
    const Y1 = g.y1 * v.ws - v.cy
    ctx.strokeStyle = 'rgba(26,26,26,0.2)'
    ctx.lineWidth = 1
    ctx.beginPath()
    for (let c = 0; c <= g.cols; c++) {
      const x = Math.round(X0 + ((X1 - X0) * c) / g.cols) + 0.5
      ctx.moveTo(x, Math.max(Y0, 0))
      ctx.lineTo(x, Math.min(Y1, v.h))
    }
    for (let r = 0; r <= g.rows; r++) {
      const y = Math.round(Y0 + ((Y1 - Y0) * r) / g.rows) + 0.5
      ctx.moveTo(Math.max(X0, 0), y)
      ctx.lineTo(Math.min(X1, v.w), y)
    }
    ctx.stroke()
  }

  private drawMargins(v: ReturnType<PinLayer['view']>) {
    const g = this.grid
    if (!g) return
    const ctx = this.ctx
    const X0 = g.x0 * v.ws - v.cx
    const X1 = g.x1 * v.ws - v.cx
    const Y0 = g.y0 * v.ws - v.cy
    const Y1 = g.y1 * v.ws - v.cy
    ctx.fillStyle = '#FFFFFF'
    ctx.fillRect(0, 0, v.w, MARGIN)
    ctx.fillRect(0, 0, MARGIN, v.h)
    ctx.fillStyle = INK
    ctx.fillRect(0, MARGIN, v.w, 1)
    ctx.fillRect(MARGIN, 0, 1, v.h)
    ctx.font = '700 11px "Archivo Variable", Archivo, system-ui, sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    const cw = (X1 - X0) / g.cols
    for (let c = 0; c < g.cols; c++) {
      const a = Math.max(X0 + c * cw, MARGIN)
      const b = Math.min(X0 + (c + 1) * cw, v.w)
      if (b - a < 14) continue
      ctx.fillText(colLetter(c), (a + b) / 2, MARGIN / 2 + 0.5)
      if (c > 0 && X0 + c * cw > MARGIN) ctx.fillRect(Math.round(X0 + c * cw), 0, 1, MARGIN)
    }
    const rh = (Y1 - Y0) / g.rows
    for (let r = 0; r < g.rows; r++) {
      const a = Math.max(Y0 + r * rh, MARGIN)
      const b = Math.min(Y0 + (r + 1) * rh, v.h)
      if (b - a < 14) continue
      ctx.fillText(String(r + 1), MARGIN / 2 + 0.5, (a + b) / 2)
      if (r > 0 && Y0 + r * rh > MARGIN) ctx.fillRect(0, Math.round(Y0 + r * rh), MARGIN, 1)
    }
  }
}
