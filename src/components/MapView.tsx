import * as maplibregl from 'maplibre-gl'
import { useEffect, useImperativeHandle, useRef, useState, type Ref } from 'react'
import { Maximize2Icon, MinusIcon, PlusIcon, XIcon } from 'lucide-react'
import type { Dataset, Pin, Place } from '@/lib/dataset'
import { cellCode, nearestPlace, type AtlasGrid } from '@/lib/grid'
import { windowLabel } from '@/lib/time'
import { registerAtlasGlyphs } from '@/map/glyphs'
import { PinLayer } from '@/map/pins'
import { atlasStyle } from '@/map/style'

export interface MapHandle {
  fitBounds: (b: [number, number, number, number], opts?: { animate?: boolean }) => void
  view: () => { lat: number; lon: number; zoom: number }
}

interface Props {
  ref?: Ref<MapHandle>
  dataset: Dataset | null
  grid: AtlasGrid | null
  /** names for pins and squares: the dataset's own, or ones read from the basemap */
  places?: Place[]
  t: number
  step: number
  dropMs: number
  initialView?: { lat: number; lon: number; zoom: number }
  /** borough and district names, lettered above the pins */
  districts?: Place[]
}

// MapLibre 6 looks for its worker beside its own bundle; vite.config.ts serves it from the site root.
maplibregl.setWorkerUrl(new URL(`${import.meta.env.BASE_URL}maplibre-gl-worker.mjs`, window.location.href).href)
registerAtlasGlyphs()

/** Longest the first pins wait for the basemap before dropping anyway. */
const MAP_WAIT_MS = 2500

interface Popup {
  pin: Pin
  lon: number
  lat: number
  x: number
  y: number
}

export function MapView({ ref, dataset, grid, places, districts, t, step, dropMs, initialView }: Props) {
  const el = useRef<HTMLDivElement>(null)
  const mapRef = useRef<maplibregl.Map | null>(null)
  const layerRef = useRef<PinLayer | null>(null)
  const [popup, setPopup] = useState<Popup | null>(null)
  // The wall is pinned onto a drawn map: pins wait for the basemap's first full render,
  // or MAP_WAIT_MS at most, so a slow or failing tile server never leaves the page empty.
  const [mapReady, setMapReady] = useState(false)
  const initial = useRef(initialView)
  const datasetRef = useRef(dataset)

  useImperativeHandle(ref, () => ({
    fitBounds: (b, opts) => {
      mapRef.current?.fitBounds(
        [
          [b[0], b[1]],
          [b[2], b[3]],
        ],
        { padding: 40, duration: opts?.animate === false ? 0 : 900, essential: false },
      )
    },
    view: () => {
      const m = mapRef.current
      if (!m) return { lat: 40.7128, lon: -74.0059, zoom: 11 }
      const c = m.getCenter()
      return { lat: c.lat, lon: c.lng, zoom: m.getZoom() }
    },
  }))

  useEffect(() => {
    const iv = initial.current
    const map = new maplibregl.Map({
      container: el.current!,
      style: atlasStyle,
      center: iv ? [iv.lon, iv.lat] : [-73.95, 40.7],
      zoom: iv?.zoom ?? 10.4,
      minZoom: 8,
      maxZoom: 17,
      dragRotate: false,
      pitchWithRotate: false,
      renderWorldCopies: false,
      attributionControl: { compact: true },
    })
    map.touchZoomRotate.disableRotation()
    map.keyboard.disableRotation()
    const layer = new PinLayer(map, map.getContainer())
    layer.reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    mapRef.current = map
    layerRef.current = layer
    map.on('error', (e) => console.warn('[map]', e.error?.message ?? e))
    const ready = () => setMapReady(true)
    map.once('load', ready)
    const readyTimer = window.setTimeout(ready, MAP_WAIT_MS)
    const onMove = (e: maplibregl.MapMouseEvent) => {
      const hit = layer.pick(e.point.x, e.point.y)
      map.getCanvas().style.cursor = hit ? 'pointer' : ''
    }
    const onOut = () => layer.clearPick()
    const onClick = (e: maplibregl.MapMouseEvent) => {
      const hit = layer.pick(e.point.x, e.point.y)
      const d = datasetRef.current
      if (!hit || !d) return setPopup(null)
      const lon = d.locLon[hit.pin.loc]
      const lat = d.locLat[hit.pin.loc]
      const pt = map.project([lon, lat])
      setPopup({ pin: hit.pin, lon, lat, x: pt.x, y: pt.y })
    }
    // keep an open popup on its pin while the map pans
    const onMapMove = () =>
      setPopup((p) => {
        if (!p) return p
        const pt = map.project([p.lon, p.lat])
        return { ...p, x: pt.x, y: pt.y }
      })
    map.on('mousemove', onMove)
    map.on('mouseout', onOut)
    map.on('click', onClick)
    map.on('move', onMapMove)
    return () => {
      window.clearTimeout(readyTimer)
      layer.destroy()
      map.remove()
      mapRef.current = null
      layerRef.current = null
    }
  }, [])

  useEffect(() => {
    layerRef.current?.setDistricts(districts ?? [])
  }, [districts])

  // A new dataset resets the wall; new square names only relabel it.
  const shown = useRef<Dataset | null>(null)
  useEffect(() => {
    datasetRef.current = dataset
    const layer = layerRef.current
    if (!layer) return
    if (shown.current !== dataset) {
      shown.current = dataset
      layer.setData(dataset, grid)
      setPopup(null)
    } else layer.setGrid(grid)
  }, [dataset, grid])

  // The first window of a newly loaded dataset pins the wall slowly, staggered;
  // every later tick drops its pins quickly.
  const timing = useRef({ dropMs, pinned: null as Dataset | null })
  useEffect(() => {
    timing.current.dropMs = dropMs
  }, [dropMs])
  useEffect(() => {
    if (!dataset || !mapReady) return
    const first = timing.current.pinned !== dataset
    timing.current.pinned = dataset
    layerRef.current?.setWindow(t, step, first ? { dropMs: 520, stagger: 900 } : { dropMs: timing.current.dropMs, stagger: 60 })
    setPopup(null) // a popup describes one window; it closes when the window moves on
  }, [t, step, dataset, mapReady])

  useEffect(() => {
    if (!popup) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setPopup(null)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [popup])

  const cell = popup && grid ? grid.cellOfLoc[popup.pin.loc] : -1
  const place = popup ? nearestPlace(places, popup.lon, popup.lat) : ''
  const zoom = (fn: (m: maplibregl.Map) => void) => () => mapRef.current && fn(mapRef.current)

  return (
    <div className="absolute inset-0">
      {/* MapLibre's stylesheet sets position: relative on its container, so size it with h/w, not inset. */}
      <div ref={el} className="h-full w-full" role="region" aria-label="Map of pins at the selected time" />
      {popup && dataset && grid && (
        <div
          className="absolute z-10 w-56 -translate-x-1/2 -translate-y-full rounded-md border border-ink bg-white p-3 pr-8 text-sm shadow-[0_6px_16px_rgba(26,26,26,0.16)]"
          style={{ left: popup.x, top: popup.y - 16 }}
          role="dialog"
          aria-label="Pin details"
        >
          <button
            type="button"
            onClick={() => setPopup(null)}
            className="absolute top-2 right-2 grid size-6 place-items-center rounded-sm text-muted-foreground hover:bg-muted hover:text-ink"
            aria-label="Close pin details"
          >
            <XIcon className="size-4" />
          </button>
          <p className="flex items-center gap-2 font-bold">
            <span className="rounded-[3px] border border-ink px-1 text-[11px] leading-4" title={`Atlas square ${cellCode(grid, cell)}`}>
              {cellCode(grid, cell)}
            </span>
            {place}
          </p>
          <p className="mt-1.5 text-muted-foreground">
            <b className="text-ink">{popup.pin.n.toLocaleString('en-US')}</b> {popup.pin.n === 1 ? dataset.unit.replace(/s$/, '') : dataset.unit} at{' '}
            {windowLabel(t, step, dataset.bucketSeconds)}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            {popup.lat.toFixed(5)}, {popup.lon.toFixed(5)}
          </p>
        </div>
      )}
      <div className="absolute right-3 bottom-9 z-10 flex flex-col overflow-hidden rounded-md border border-ink bg-white shadow-[0_2px_6px_rgba(26,26,26,0.12)]" data-map-obstacle>
        <button type="button" className="grid size-9 place-items-center hover:bg-muted" aria-label="Zoom in" onClick={zoom((m) => m.zoomIn())}>
          <PlusIcon className="size-4" />
        </button>
        <button type="button" className="grid size-9 place-items-center border-t border-rule hover:bg-muted" aria-label="Zoom out" onClick={zoom((m) => m.zoomOut())}>
          <MinusIcon className="size-4" />
        </button>
        <button
          type="button"
          className="grid size-9 place-items-center border-t border-rule hover:bg-muted"
          aria-label="Fit the whole dataset"
          onClick={zoom((m) => dataset && m.fitBounds([[dataset.bounds[0], dataset.bounds[1]], [dataset.bounds[2], dataset.bounds[3]]], { padding: 40 }))}
        >
          <Maximize2Icon className="size-3.5" />
        </button>
      </div>
    </div>
  )
}
