import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { BookOpenIcon, LinkIcon, UploadIcon } from 'lucide-react'
import { toast } from 'sonner'
import { DataSheet } from '@/components/DataSheet'
import { GuideSheet } from '@/components/GuideSheet'
import { BigTime, LegendPanel, fmt, type LoadState, type Square } from '@/components/LegendPanel'
import { MapView, type MapHandle } from '@/components/MapView'
import { SPEEDS, Timeline, type SpeedId } from '@/components/Timeline'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Sheet, SheetContent, SheetTitle } from '@/components/ui/sheet'
import { decodeDataset, fetchDatasetBytes } from '@/lib/binary'
import { fetchCsv, parseCsv } from '@/lib/csv'
import { buildDataset, nextBusy, windowPins, type Dataset, type DatasetSource, type Place } from '@/lib/dataset'
import { NYC_PLACES, NYPD_FILE } from '@/lib/examples'
import { cellBounds, cellCode, makeGrid } from '@/lib/grid'
import { fetchBasemapPlaces, type BasemapPlaces } from '@/map/basemapPlaces'
import { decodeShare, encodeShare } from '@/lib/share'
import { loadTilesetRows, tilesetId } from '@/lib/tileset'
import { nowSecondsLocal, wrap } from '@/lib/time'

const shared = decodeShare(window.location.hash)
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
const EXAMPLE: DatasetSource = { kind: 'example', id: 'nypd' }
// Zoom 11 is where the basemap starts carrying borough names.
const EXAMPLE_VIEW = window.innerWidth < 768 ? { lat: 40.73, lon: -73.93, zoom: 9.9 } : { lat: 40.728, lon: -73.905, zoom: 11 }
const mb = (b: number) => (b / 1e6).toFixed(1)
const frame = () => new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0)))
const nameFromUrl = (u: string) => decodeURIComponent(u.split(/[?#]/)[0].split('/').pop() || 'CSV from URL')

function Wordmark() {
  return (
    <a href="./" className="flex items-center gap-2 rounded-sm" aria-label="mapbR home">
      <svg width="16" height="26" viewBox="0 0 16 26" aria-hidden="true">
        <path d="M8 12v13" stroke="#1A1A1A" strokeWidth="1.6" strokeLinecap="round" />
        <circle cx="8" cy="7.5" r="6.5" fill="#1A1A1A" />
      </svg>
      <span className="font-atlas text-[28px] leading-none">mapbR</span>
    </a>
  )
}

export default function App() {
  const [dataset, setDataset] = useState<Dataset | null>(null)
  const [source, setSource] = useState<DatasetSource>(shared.source ?? EXAMPLE)
  const [loading, setLoading] = useState<LoadState | null>({ label: 'Pinning the wall', progress: null })
  const [error, setError] = useState<string | null>(null)
  const [sheetError, setSheetError] = useState<string | null>(null)
  const [t, setT] = useState(() => shared.t ?? Math.floor(nowSecondsLocal() / 60) * 60)
  const [step, setStep] = useState(shared.step ?? 60)
  const [playing, setPlaying] = useState(false)
  const [speed, setSpeed] = useState<SpeedId>('normal')
  const [dataOpen, setDataOpen] = useState(false)
  const [guideOpen, setGuideOpen] = useState(false)
  const [legendOpen, setLegendOpen] = useState(false)
  const mapRef = useRef<MapHandle>(null)
  const loadSeq = useRef(0)
  const written = useRef(window.location.hash)
  const lastSource = useRef<{ src: DatasetSource; file?: File }>({ src: shared.source ?? EXAMPLE })

  // The basemap's own place labels over the data's extent: borough lettering for every
  // dataset, and square and pin names for datasets that bring none.
  const [basemap, setBasemap] = useState<(BasemapPlaces & { d: Dataset }) | null>(null)
  useEffect(() => {
    if (!dataset) return
    let live = true
    fetchBasemapPlaces(dataset.bounds)
      .then((r) => live && setBasemap({ ...r, d: dataset }))
      .catch(() => {})
    return () => {
      live = false
    }
  }, [dataset])
  const mine = basemap?.d === dataset ? basemap : null
  const places: Place[] | undefined = dataset?.places ?? mine?.names
  const districts = mine?.districts
  const grid = useMemo(() => (dataset ? makeGrid(dataset, places) : null), [dataset, places])

  const load = useCallback(async (src: DatasetSource, file?: File, opts: { fromSheet?: boolean; keepView?: boolean; autoplay?: boolean } = {}) => {
    const seq = ++loadSeq.current
    lastSource.current = { src, file }
    setError(null)
    setSheetError(null)
    setLoading({ label: src.kind === 'example' ? 'Pinning the wall' : 'Reading your data', progress: null })
    try {
      let d: Dataset
      let note = ''
      if (src.kind === 'example') {
        const bytes = await fetchDatasetBytes(`${import.meta.env.BASE_URL}${NYPD_FILE}`, (got, total) => {
          if (seq === loadSeq.current) setLoading({ label: total ? `Pinning the wall · ${mb(got)} of ${mb(total)} MB` : 'Pinning the wall', progress: total ? got / total : null })
        })
        d = decodeDataset(bytes, { name: 'NYPD complaints, 2013–15', unit: 'complaints', span: 'across 2013–15', source: src, places: NYC_PLACES })
      } else if (src.kind === 'tileset') {
        const r = await loadTilesetRows(src, (done, total) => {
          if (seq === loadSeq.current) setLoading({ label: `Reading tiles · ${done} of ${total}`, progress: done / total })
        })
        setLoading({ label: `Indexing ${fmt(r.rows.length)} points`, progress: null })
        await frame()
        d = buildDataset(r.rows, { name: r.tilejson.name || tilesetId(src.tileset), unit: 'occurrences', source: { ...src, sourceLayer: r.sourceLayer } })
        note = r.skipped ? ` · ${fmt(r.skipped)} without a readable time skipped` : ''
      } else {
        const r = src.kind === 'csv-url' ? await fetchCsv(src.url) : await parseCsv(file!)
        setLoading({ label: `Indexing ${fmt(r.rows.length)} rows`, progress: null })
        await frame()
        const name = src.kind === 'csv-url' ? nameFromUrl(src.url) : src.fileName
        d = buildDataset(r.rows, { name, unit: 'occurrences', source: src })
        note = r.skipped ? ` · ${fmt(r.skipped)} rows skipped` : ''
      }
      if (seq !== loadSeq.current) return
      setDataset(d)
      setSource(d.source)
      setLoading(null)
      setStep((s) => (s < d.bucketSeconds ? d.bucketSeconds : s))
      if (!opts.keepView) mapRef.current?.fitBounds(d.bounds)
      if (opts.fromSheet) {
        setDataOpen(false)
        toast.success(`${d.name} is pinned`, { description: `${fmt(d.total)} ${d.unit} at ${fmt(d.locLon.length)} places${note}` })
      }
      if (opts.autoplay && !reducedMotion) setPlaying(true)
    } catch (e) {
      if (seq !== loadSeq.current) return
      const msg = e instanceof Error ? e.message : String(e)
      setLoading(null)
      if (opts.fromSheet) setSheetError(msg)
      else setError(msg)
    }
  }, [])

  useEffect(() => {
    const src = shared.source ?? EXAMPLE
    void load(src, undefined, { keepView: !!shared.view || src.kind === 'example', autoplay: shared.t === undefined })
  }, [load])

  // A pasted or edited link (hash change) is a different map: start it fresh.
  useEffect(() => {
    const onHash = () => window.location.hash !== written.current && window.location.reload()
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  // playback: advance one step per tick
  const tickMs = Math.max(40, (step / 3600) * SPEEDS.find((s) => s.id === speed)!.hourMs)
  useEffect(() => {
    if (!playing || !dataset) return
    let raf = 0
    let last = performance.now()
    let acc = 0
    const loop = (now: number) => {
      acc += now - last
      last = now
      if (acc >= tickMs) {
        const n = Math.floor(acc / tickMs)
        acc -= n * tickMs
        setT((x) => wrap(x - (x % step) + n * step))
      }
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [playing, dataset, step, tickMs])

  // space toggles playback unless typing
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement
      if (e.code !== 'Space' || el.closest('input,textarea,select,button,[role="slider"],[role="combobox"],[role="dialog"]')) return
      e.preventDefault()
      if (dataset) setPlaying((p) => !p)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [dataset])

  const pins = useMemo(() => (dataset ? windowPins(dataset, t, step) : []), [dataset, t, step])
  const total = useMemo(() => pins.reduce((s, p) => s + p.n, 0), [pins])
  const squares: Square[] = useMemo(() => {
    if (!grid) return []
    const sums = new Map<number, number>()
    for (const p of pins) {
      const c = grid.cellOfLoc[p.loc]
      sums.set(c, (sums.get(c) ?? 0) + p.n)
    }
    return [...sums]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([cell, n]) => ({ cell, n, code: cellCode(grid, cell), name: grid.names[cell] }))
  }, [pins, grid])
  const busyNext = useMemo(() => (dataset && total === 0 ? nextBusy(dataset, t) : null), [dataset, total, t])
  const steps = dataset && dataset.bucketSeconds < 60 ? [1, 10, 60, 300, 900] : [60, 300, 900]

  const share = async () => {
    const view = mapRef.current?.view()
    const hash = encodeShare({ source: source.kind === 'csv-file' ? undefined : source, t, step, view })
    written.current = `#${hash}`
    window.history.replaceState(null, '', written.current)
    const url = window.location.href
    const viewOnly = source.kind === 'csv-file'
    try {
      await navigator.clipboard.writeText(url)
      toast.success('Link copied', {
        description: viewOnly ? 'This map uses a file from your computer, so the link shares the time and view only. Load the CSV from a URL to share the data.' : 'It opens this map at this time and view.',
      })
    } catch {
      toast('Copy this link', { description: url })
    }
  }

  const flyToSquare = (cell: number) => {
    if (!grid) return
    mapRef.current?.fitBounds(cellBounds(grid, cell))
    setLegendOpen(false)
  }

  const datasetItems = [
    { value: 'nypd', label: 'NYPD complaints, 2013–15' },
    ...(dataset && source.kind !== 'example' ? [{ value: 'custom', label: dataset.name }] : []),
  ]
  const selected = source.kind === 'example' ? 'nypd' : 'custom'
  const datasetSwitch = (className?: string) => (
    <Select items={datasetItems} value={selected} onValueChange={(v) => v === 'nypd' && source.kind !== 'example' && void load(EXAMPLE, undefined, { keepView: false })}>
      <SelectTrigger className={`h-9 border-input pl-3 font-semibold ${className ?? ''}`} aria-label="Dataset">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {datasetItems.map((i) => (
          <SelectItem key={i.value} value={i.value}>
            {i.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
  const dropMs = playing ? Math.min(300, Math.max(90, tickMs * 0.85)) : 240

  const legendProps = {
    dataset,
    t,
    step,
    total,
    squares,
    loading,
    error,
    nextBusy: busyNext,
    onSquare: flyToSquare,
    onJump: (x: number) => {
      setPlaying(false)
      setT(x)
    },
    onRetry: () => void load(lastSource.current.src, lastSource.current.file, { keepView: true }),
  }

  return (
    <div className="grid h-dvh grid-rows-[56px_minmax(0,1fr)_auto] overflow-hidden">
      <header className="flex items-center gap-3 border-b border-ink bg-white pr-3 pl-4 md:gap-4 md:pr-5">
        <Wordmark />
        <div className="hidden items-center gap-2 md:flex">
          {datasetSwitch('max-w-[300px]')}
          {source.kind === 'example' && <span className="rounded-[4px] bg-paper px-1.5 py-0.5 text-[11px] font-semibold text-muted-foreground">Example</span>}
        </div>
        <nav className="hidden items-center gap-1 md:flex" aria-label="Sections">
          <a href="#" aria-current="page" onClick={(e) => e.preventDefault()} className="rounded-md bg-paper px-2.5 py-1.5 text-sm font-semibold">
            Map
          </a>
          <button type="button" className="rounded-md px-2.5 py-1.5 text-sm font-semibold text-muted-foreground hover:bg-muted hover:text-ink" onClick={() => setGuideOpen(true)}>
            Guide
          </button>
        </nav>
        <div className="flex-1" />
        <Button variant="ghost" size="icon-lg" className="md:hidden" aria-label="Guide" onClick={() => setGuideOpen(true)}>
          <BookOpenIcon />
        </Button>
        <Button variant="outline" size="lg" className="border-ink px-3 font-semibold" onClick={() => setDataOpen(true)} aria-label="Bring your data">
          <UploadIcon />
          <span className="hidden sm:inline">Bring your data</span>
        </Button>
        <Button size="lg" className="px-3 font-semibold" onClick={share} aria-label="Share this map">
          <LinkIcon />
          <span className="hidden sm:inline">Share</span>
        </Button>
      </header>

      <main className="grid min-h-0 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="relative min-h-0 overflow-hidden" data-map-root>
          <MapView
            ref={mapRef}
            dataset={dataset}
            grid={grid}
            places={places}
            t={t}
            step={step}
            dropMs={dropMs}
            initialView={shared.view ?? (source.kind === 'example' ? EXAMPLE_VIEW : undefined)}
            districts={districts}
          />
          <button
            type="button"
            onClick={() => setLegendOpen(true)}
            className="absolute top-7 left-7 z-10 rounded-md border border-ink bg-white px-3 pt-2.5 pb-2 text-left shadow-[0_4px_12px_rgba(26,26,26,0.14)] lg:hidden"
            aria-label="Open legend and busiest squares"
            data-map-obstacle
          >
            <BigTime t={t} dataset={dataset} className="text-[44px]" />
            <span className="mt-1.5 block text-xs text-muted-foreground">
              {loading ? loading.label : `${fmt(total)} ${dataset?.unit ?? ''}`} · <span className="font-semibold text-ink underline">Legend</span>
            </span>
            {dataset && <span className="mt-0.5 block max-w-[210px] truncate text-xs font-semibold">{dataset.name}</span>}
          </button>
        </div>
        <LegendPanel className="hidden border-l border-ink lg:flex" {...legendProps} />
      </main>

      <Timeline
        dataset={dataset}
        t={t}
        step={step}
        steps={steps}
        playing={playing}
        speed={speed}
        disabled={!dataset}
        onPlay={setPlaying}
        onSeek={setT}
        onStep={(s) => {
          setStep(s)
          setT((x) => x - (x % s))
        }}
        onSpeed={setSpeed}
      />

      <Sheet open={legendOpen} onOpenChange={setLegendOpen}>
        <SheetContent side="bottom" className="max-h-[85dvh] gap-0 border-ink p-0">
          <SheetTitle className="sr-only">Legend and busiest squares</SheetTitle>
          <LegendPanel className="flex" {...legendProps} top={<div className="pr-10">{datasetSwitch('w-full')}</div>} />
        </SheetContent>
      </Sheet>
      <DataSheet open={dataOpen} onOpenChange={setDataOpen} loading={dataOpen ? loading : null} error={sheetError} onLoad={(src, file) => void load(src, file, { fromSheet: true })} />
      <GuideSheet open={guideOpen} onOpenChange={setGuideOpen} />
    </div>
  )
}
