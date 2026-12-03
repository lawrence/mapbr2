import { latFromY, lonFromX, mercX, mercY, type Dataset, type Place } from './dataset.ts'

/** Atlas lettering skips I and O, as printed street atlases do. */
const LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ'

export interface AtlasGrid {
  cols: number
  rows: number
  /** mercator bounds of the grid */
  x0: number
  y0: number
  x1: number
  y1: number
  cellOfLoc: Uint16Array
  names: string[]
}

/** `places` name the squares; defaults to the dataset's own list. */
export function makeGrid(d: Dataset, places: Place[] | undefined = d.places): AtlasGrid {
  const [w, s, e, n] = d.bounds
  let x0 = mercX(w)
  let x1 = mercX(e)
  let y0 = mercY(n)
  let y1 = mercY(s)
  const padX = (x1 - x0) * 0.01 || 0.0005
  const padY = (y1 - y0) * 0.01 || 0.0005
  x0 -= padX
  x1 += padX
  y0 -= padY
  y1 += padY
  const cols = 8
  const rows = Math.min(10, Math.max(4, Math.round((cols * (y1 - y0)) / (x1 - x0))))
  const L = d.locX.length
  const cellOfLoc = new Uint16Array(L)
  for (let i = 0; i < L; i++) {
    const c = Math.min(cols - 1, Math.max(0, Math.floor(((d.locX[i] - x0) / (x1 - x0)) * cols)))
    const r = Math.min(rows - 1, Math.max(0, Math.floor(((d.locY[i] - y0) / (y1 - y0)) * rows)))
    cellOfLoc[i] = r * cols + c
  }
  const grid: AtlasGrid = { cols, rows, x0, y0, x1, y1, cellOfLoc, names: new Array(cols * rows).fill('') }
  if (places?.length) nameCells(grid, d, places)
  return grid
}

/** Names each square after the place nearest its all-day centre of activity. */
function nameCells(g: AtlasGrid, d: Dataset, list: Place[]) {
  const K = g.cols * g.rows
  const sx = new Float64Array(K)
  const sy = new Float64Array(K)
  const sn = new Float64Array(K)
  for (let k = 0; k < d.rowLoc.length; k++) {
    const l = d.rowLoc[k]
    const c = g.cellOfLoc[l]
    const n = d.rowN[k]
    sx[c] += d.locX[l] * n
    sy[c] += d.locY[l] * n
    sn[c] += n
  }
  const cw = (g.x1 - g.x0) / g.cols
  const all = list.map((p) => ({ name: p.name, coarse: !!p.coarse, x: mercX(p.lon), y: mercY(p.lat) }))
  const fine = all.filter((p) => !p.coarse)
  const coarse = all.filter((p) => p.coarse)
  const nearest = (ps: typeof all, cx: number, cy: number) => {
    let best = ''
    let bestD = Infinity
    for (const p of ps) {
      const dd = (p.x - cx) ** 2 + (p.y - cy) ** 2
      if (dd < bestD) {
        bestD = dd
        best = p.name
      }
    }
    return Math.sqrt(bestD) < cw * 1.25 ? best : ''
  }
  for (let c = 0; c < K; c++) {
    if (!sn[c]) continue
    const cx = sx[c] / sn[c]
    const cy = sy[c] / sn[c]
    g.names[c] = nearest(fine, cx, cy) || nearest(coarse, cx, cy)
  }
}

export function colLetter(c: number) {
  return LETTERS[c] ?? String(c + 1)
}

export function cellCode(g: AtlasGrid, cell: number) {
  return `${colLetter(cell % g.cols)}${Math.floor(cell / g.cols) + 1}`
}

/** [west, south, east, north] of a square */
export function cellBounds(g: AtlasGrid, cell: number): [number, number, number, number] {
  const c = cell % g.cols
  const r = Math.floor(cell / g.cols)
  const cw = (g.x1 - g.x0) / g.cols
  const rh = (g.y1 - g.y0) / g.rows
  return [lonFromX(g.x0 + c * cw), latFromY(g.y0 + (r + 1) * rh), lonFromX(g.x0 + (c + 1) * cw), latFromY(g.y0 + r * rh)]
}

/** The listed place nearest a point, within ~2.5 km; '' when none is close. */
export function nearestPlace(places: Place[] | undefined, lon: number, lat: number) {
  if (!places?.length) return ''
  const kx = Math.cos((lat * Math.PI) / 180)
  const pick = (coarse: boolean) => {
    let best = ''
    let bestD = Infinity
    for (const p of places) {
      if (!!p.coarse !== coarse) continue
      const dd = ((p.lon - lon) * kx) ** 2 + (p.lat - lat) ** 2
      if (dd < bestD) {
        bestD = dd
        best = p.name
      }
    }
    return Math.sqrt(bestD) * 111 < 2.5 ? best : ''
  }
  return pick(false) || pick(true)
}
