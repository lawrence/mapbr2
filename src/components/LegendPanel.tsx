import { motion, useReducedMotion } from 'motion/react'
import { Button } from '@/components/ui/button'
import { PIN_STEPS, type Dataset } from '@/lib/dataset'
import { clock12, hhmm, hhmmss, stepLabel, windowLabel } from '@/lib/time'
import { PIN_FILL, PIN_R } from '@/map/pins'
import { cn } from '@/lib/utils'

export interface Square {
  cell: number
  code: string
  name: string
  n: number
}

export interface LoadState {
  label: string
  /** 0..1, or null when indeterminate */
  progress: number | null
}

interface Props {
  className?: string
  /** rendered above the time, e.g. the dataset switch in the phone sheet */
  top?: React.ReactNode
  dataset: Dataset | null
  t: number
  step: number
  total: number
  squares: Square[]
  loading: LoadState | null
  error: string | null
  nextBusy: number | null
  onSquare: (cell: number) => void
  onJump: (t: number) => void
  onRetry: () => void
}

export function fmt(n: number) {
  return Math.round(n).toLocaleString('en-US')
}

export function BigTime({ t, dataset, className }: { t: number; dataset: Dataset | null; className?: string }) {
  const secs = dataset && dataset.bucketSeconds < 60
  return <span className={cn('font-atlas block leading-[0.82] tabular-nums', className)}>{secs ? hhmmss(t) : hhmm(t)}</span>
}

export function LegendPanel({ className, top, dataset, t, step, total, squares, loading, error, nextBusy, onSquare, onJump, onRetry }: Props) {
  const reduce = useReducedMotion()
  const unit = dataset?.unit ?? 'points'
  const one = unit.replace(/s$/, '')
  const span = step <= (dataset?.bucketSeconds ?? 60) ? 'at this minute' : `in ${windowLabel(t, step, dataset?.bucketSeconds ?? 60)}`
  return (
    <aside className={cn('flex min-h-0 flex-col gap-5 overflow-y-auto bg-white px-6 py-5', className)} aria-label="Legend and busiest squares">
      {top}
      <div>
        <BigTime t={t} dataset={dataset} className="text-[104px]" />
        <p className="mt-2.5 text-[13px] text-muted-foreground">
          {clock12(t)} · {stepLabel(step)} step
        </p>
      </div>

      {error ? (
        <div role="alert" className="rounded-md border border-destructive/40 bg-destructive/5 p-3 text-sm">
          <p className="font-semibold text-destructive">The data did not load</p>
          <p className="mt-1 text-muted-foreground">{error}</p>
          <Button size="sm" variant="outline" className="mt-3" onClick={onRetry}>
            Try again
          </Button>
        </div>
      ) : loading ? (
        <div aria-live="polite">
          <p className="text-sm font-semibold">{loading.label}</p>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted">
            <div
              className={cn('h-full bg-ink transition-[width] duration-200', loading.progress === null && 'w-1/3 animate-pulse')}
              style={loading.progress === null ? undefined : { width: `${Math.round(loading.progress * 100)}%` }}
            />
          </div>
        </div>
      ) : (
        <div className="flex items-baseline gap-3" aria-live="off">
          <b className="font-atlas text-[34px] leading-none">{fmt(total)}</b>
          <span className="text-[13px] leading-snug text-muted-foreground">
            {total === 1 ? one : unit} {span}
            {dataset?.span && (
              <>
                <br />
                {dataset.span}
              </>
            )}
          </span>
        </div>
      )}

      {!loading && !error && dataset && total === 0 && nextBusy !== null && (
        <div className="rounded-md bg-muted p-3 text-sm">
          <p>No pins in this window.</p>
          <Button size="sm" variant="outline" className="mt-2" onClick={() => onJump(nextBusy)}>
            Jump to {hhmm(nextBusy)}
          </Button>
        </div>
      )}

      <hr className="border-rule" />

      <section>
        <h2 className="text-[13px] font-bold">Pins per location</h2>
        <ul className="mt-2.5 flex gap-1.5">
          {PIN_STEPS.map((label, i) => (
            <li key={label} className="flex w-14 flex-col items-center gap-1 text-xs font-semibold">
              <svg width="24" height="24" aria-hidden="true">
                <circle cx="12" cy="12" r={PIN_R[i] * 1.12} fill={PIN_FILL[i]} stroke="#1A1A1A" strokeWidth="1" />
              </svg>
              {label}
            </li>
          ))}
        </ul>
        <p className="mt-3 flex items-center gap-2.5 text-[12.5px] text-muted-foreground">
          <svg width="34" height="10" aria-hidden="true">
            <g fill="#2B2618">
              <rect x="2" y="4" width="2" height="2" opacity=".6" />
              <rect x="11" y="2" width="2" height="2" opacity=".45" />
              <rect x="19" y="6" width="2" height="2" opacity=".3" />
              <rect x="28" y="3" width="2" height="2" opacity=".18" />
            </g>
          </svg>
          Pinholes: where pins stood in the hour before
        </p>
      </section>

      <hr className="border-rule" />

      <section>
        <h2 className="text-[13px] font-bold">Busiest squares at {windowLabel(t, step, dataset?.bucketSeconds ?? 60)}</h2>
        {squares.length === 0 ? (
          <p className="mt-2 text-sm text-muted-foreground">{loading ? 'Squares appear once the pins are up.' : 'Nothing pinned in this window.'}</p>
        ) : (
          <ol className="mt-1.5">
            {squares.map((s) => (
              <motion.li key={s.cell} layout={reduce ? false : 'position'} transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}>
                <button
                  type="button"
                  onClick={() => onSquare(s.cell)}
                  className="grid h-9 w-full grid-cols-[34px_1fr_auto] items-center border-b border-[#EEEADC] text-left text-sm hover:bg-muted/70 focus-visible:bg-muted"
                  aria-label={`Zoom to square ${s.code}${s.name ? `, ${s.name}` : ''}: ${fmt(s.n)} ${unit}`}
                  title={s.name ? undefined : `Atlas square ${s.code}`}
                >
                  <span className="w-[26px] rounded-[3px] border border-ink py-px text-center text-[11px] font-bold">{s.code}</span>
                  <span className="truncate pr-2">{s.name}</span>
                  <b className="text-[15px]">{fmt(s.n)}</b>
                </button>
              </motion.li>
            ))}
          </ol>
        )}
      </section>

      {dataset?.source.kind === 'example' && (
        <p className="mt-auto pt-2 text-xs leading-relaxed text-muted-foreground">
          Data: NYPD Complaint Data Historic, NYC Open Data. {fmt(dataset.total)} complaints from 2013–15 with dates removed, counted by the minute they were reported.
        </p>
      )}
    </aside>
  )
}
