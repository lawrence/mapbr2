import { useMemo, useRef } from 'react'
import { PauseIcon, PlayIcon } from 'lucide-react'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { dayBins, windowTotal, type Dataset } from '@/lib/dataset'
import { DAY, clock12, hhmm, hhmmss, stepLabel, wrap } from '@/lib/time'
import { cn } from '@/lib/utils'
import { fmt } from './LegendPanel'

export const SPEEDS = [
  { id: 'slow', label: '1 hour per 30 s', hourMs: 30000 },
  { id: 'normal', label: '1 hour per 12 s', hourMs: 12000 },
  { id: 'fast', label: '1 hour per 4 s', hourMs: 4000 },
] as const
export type SpeedId = (typeof SPEEDS)[number]['id']

// Half-hour bins: every bin holds one on-the-hour or half-hour reporting spike, so bins compare fairly.
const BINS = 48

interface Props {
  dataset: Dataset | null
  t: number
  step: number
  steps: number[]
  playing: boolean
  speed: SpeedId
  disabled: boolean
  onPlay: (p: boolean) => void
  onSeek: (t: number) => void
  onStep: (s: number) => void
  onSpeed: (s: SpeedId) => void
}

export function Timeline({ dataset, t, step, steps, playing, speed, disabled, onPlay, onSeek, onStep, onSpeed }: Props) {
  const track = useRef<HTMLDivElement>(null)
  const dragging = useRef(false)
  const bins = useMemo(() => (dataset ? dayBins(dataset, BINS) : null), [dataset])
  const max = useMemo(() => (bins ? Math.max(1, ...bins) : 1), [bins])
  const hourStart = Math.floor(t / 3600) * 3600
  const hourTotal = dataset ? windowTotal(dataset, hourStart, 3600) : 0
  const playedBin = Math.floor((t / DAY) * BINS)
  const frac = t / DAY
  const snap = (x: number) => wrap(Math.round(x / step) * step)

  const seekFromPointer = (clientX: number) => {
    const r = track.current!.getBoundingClientRect()
    const f = Math.min(0.99999, Math.max(0, (clientX - r.left) / r.width))
    onSeek(snap(f * DAY))
  }

  const onKey = (e: React.KeyboardEvent) => {
    const big = e.shiftKey ? 3600 : step
    let next: number | null = null
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') next = t + big
    if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') next = t - big
    if (e.key === 'PageUp') next = t + 3600
    if (e.key === 'PageDown') next = t - 3600
    if (e.key === 'Home') next = 0
    if (e.key === 'End') next = DAY - step
    if (next !== null) {
      e.preventDefault()
      onPlay(false)
      onSeek(snap(next))
    }
  }

  const speedItems = SPEEDS.map((s) => ({ value: s.id, label: s.label }))
  const stepItems = steps.map((s) => ({ value: String(s), label: `Step ${stepLabel(s)}` }))
  const fmtT = dataset && dataset.bucketSeconds < 60 ? hhmmss : hhmm

  return (
    <footer className="grid border-t border-ink bg-white md:h-36 md:grid-cols-[280px_1fr]">
      <div className="flex items-center gap-3.5 border-rule px-4 py-3 md:border-r md:px-5">
        <button
          type="button"
          disabled={disabled}
          onClick={() => onPlay(!playing)}
          className="grid size-12 shrink-0 place-items-center rounded-full bg-ink text-white transition-transform hover:scale-[1.04] active:scale-95 disabled:opacity-40 md:size-[52px]"
          aria-label={playing ? 'Pause the day' : 'Play the day'}
        >
          {playing ? <PauseIcon className="size-5 fill-current" /> : <PlayIcon className="ml-0.5 size-5 fill-current" />}
        </button>
        <div className="min-w-0">
          <p className="text-[15px] font-bold">{playing ? 'Playing the day' : 'Paused'}</p>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            <Select items={speedItems} value={speed} onValueChange={(v) => v && onSpeed(v as SpeedId)}>
              <SelectTrigger size="sm" className="h-7 text-[12.5px]" aria-label="Playback speed">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {speedItems.map((s) => (
                  <SelectItem key={s.value} value={s.value}>
                    {s.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select items={stepItems} value={String(step)} onValueChange={(v) => v && onStep(Number(v))}>
              <SelectTrigger size="sm" className="h-7 text-[12.5px]" aria-label="Time step">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {stepItems.map((s) => (
                  <SelectItem key={s.value} value={s.value}>
                    {s.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      <div className="px-4 pt-6 pb-2 md:px-6 md:pt-[26px]">
        <div
          ref={track}
          role="slider"
          tabIndex={disabled ? -1 : 0}
          aria-label="Time of day"
          aria-valuemin={0}
          aria-valuemax={DAY - 1}
          aria-valuenow={Math.round(t)}
          aria-valuetext={`${fmtT(t)}, ${clock12(t)}`}
          aria-disabled={disabled}
          onKeyDown={onKey}
          onPointerDown={(e) => {
            if (disabled) return
            dragging.current = true
            e.currentTarget.setPointerCapture(e.pointerId)
            onPlay(false)
            seekFromPointer(e.clientX)
          }}
          onPointerMove={(e) => dragging.current && seekFromPointer(e.clientX)}
          onPointerUp={() => (dragging.current = false)}
          onPointerCancel={() => (dragging.current = false)}
          className={cn('relative h-[60px] cursor-ew-resize touch-none rounded-sm md:h-[72px]', disabled && 'cursor-default')}
        >
          <svg className="absolute inset-0 h-full w-full" viewBox={`0 0 ${BINS} 100`} preserveAspectRatio="none" aria-hidden="true">
            {bins
              ? Array.from(bins, (v, i) => {
                  const h = Math.min(100, Math.max(1.5, (v / max) * 100))
                  return <rect key={i} x={i + 0.1} y={100 - h} width={0.8} height={h} fill={i <= playedBin ? '#1A1A1A' : '#D9D5C6'} />
                })
              : Array.from({ length: BINS }, (_, i) => <rect key={i} x={i + 0.1} y={92} width={0.8} height={8} fill="#ECE8DA" />)}
          </svg>
          {dataset && (
            <div className="pointer-events-none absolute -top-3 bottom-0 w-0.5 bg-ink" style={{ left: `${frac * 100}%` }}>
              <span className="absolute -top-2.5 left-1/2 -translate-x-1/2 rounded-[3px] bg-ink px-1.5 py-px text-xs font-bold text-white">{fmtT(t)}</span>
              <span
                className={cn(
                  'absolute top-6 hidden rounded-[3px] border border-rule bg-white px-1.5 py-px text-xs font-semibold whitespace-nowrap sm:block',
                  frac > 0.78 ? 'right-2' : 'left-2',
                )}
              >
                {hhmm(hourStart)}–{hhmm(hourStart + 3600)} · {fmt(hourTotal)}
              </span>
            </div>
          )}
        </div>
        <div className="relative mt-1.5 h-5 text-[11.5px] font-semibold text-muted-foreground" aria-hidden="true">
          {Array.from({ length: 9 }, (_, i) => (
            <span key={i} className="absolute -translate-x-1/2" style={{ left: `${(i / 8) * 100}%` }}>
              {String(i * 3).padStart(2, '0')}
            </span>
          ))}
        </div>
      </div>
    </footer>
  )
}
