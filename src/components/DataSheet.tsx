import { useState } from 'react'
import { FileUpIcon, Loader2Icon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import type { DatasetSource } from '@/lib/dataset'
import { NYPD_TILESET } from '@/lib/examples'
import { MAX_TILES } from '@/lib/tileset'
import { cn } from '@/lib/utils'
import type { LoadState } from './LegendPanel'

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  loading: LoadState | null
  error: string | null
  onLoad: (source: DatasetSource, file?: File) => void
}

export function DataSheet({ open, onOpenChange, loading, error, onLoad }: Props) {
  const [over, setOver] = useState(false)
  const [url, setUrl] = useState('')
  const [ts, setTs] = useState({ token: '', tileset: '', sourceLayer: '', countProp: '', timeProp: 'time' })
  const busy = !!loading

  const takeFile = (f: File | undefined) => f && onLoad({ kind: 'csv-file', fileName: f.name }, f)

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full gap-0 border-ink sm:max-w-[440px]">
        <SheetHeader className="border-b border-rule px-6 pt-6 pb-4">
          <SheetTitle className="font-atlas text-[28px] font-extrabold">Bring your data</SheetTitle>
          <SheetDescription>Points with a time of day. Files are read in your browser and never uploaded.</SheetDescription>
        </SheetHeader>

        <Tabs defaultValue="csv" className="min-h-0 flex-1 gap-0 overflow-y-auto px-6 py-5">
          <TabsList className="w-full">
            <TabsTrigger value="csv">CSV file</TabsTrigger>
            <TabsTrigger value="tileset">Mapbox tileset</TabsTrigger>
          </TabsList>

          <TabsContent value="csv" className="mt-5 space-y-5">
            <label
              onDragOver={(e) => {
                e.preventDefault()
                setOver(true)
              }}
              onDragLeave={() => setOver(false)}
              onDrop={(e) => {
                e.preventDefault()
                setOver(false)
                takeFile(e.dataTransfer.files[0])
              }}
              className={cn(
                'flex cursor-pointer flex-col items-center gap-2 rounded-md border border-input bg-paper/50 px-4 py-8 text-center transition-colors hover:border-ink has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-ink',
                over && 'border-ink bg-map-land/60',
                busy && 'pointer-events-none opacity-60',
              )}
            >
              <FileUpIcon className="size-6" aria-hidden="true" />
              <span className="text-sm font-semibold">Drop a CSV here, or choose a file</span>
              <span className="text-xs text-muted-foreground">Columns: lat, lon, time, and an optional count</span>
              <input type="file" accept=".csv,text/csv" className="sr-only" disabled={busy} onChange={(e) => takeFile(e.target.files?.[0])} />
            </label>

            <form
              className="space-y-2"
              onSubmit={(e) => {
                e.preventDefault()
                if (url.trim()) onLoad({ kind: 'csv-url', url: url.trim() })
              }}
            >
              <Label htmlFor="csv-url">Or load a CSV from a URL</Label>
              <div className="flex gap-2">
                <Input id="csv-url" type="url" inputMode="url" placeholder="https://raw.githubusercontent.com/…/points.csv" value={url} onChange={(e) => setUrl(e.target.value)} disabled={busy} />
                <Button type="submit" variant="outline" disabled={busy || !url.trim()}>
                  Load
                </Button>
              </div>
              <p className="text-xs text-muted-foreground">A URL keeps the map shareable; a local file only shares the view.</p>
            </form>

            <div className="rounded-md border border-rule p-4 text-[13px] leading-relaxed">
              <p className="font-semibold">What the CSV needs</p>
              <ul className="mt-1.5 list-disc space-y-1 pl-4 text-muted-foreground">
                <li>
                  <code className="text-ink">lat</code> and <code className="text-ink">lon</code> in decimal degrees
                </li>
                <li>
                  <code className="text-ink">time</code> as 18:40, 18:40:05, 6:40 pm, or a full timestamp. Dates are ignored.
                </li>
                <li>
                  An optional <code className="text-ink">count</code>. Without it, each row counts once.
                </li>
              </ul>
              <a className="mt-3 inline-block font-semibold underline" href={`${import.meta.env.BASE_URL}sample-nypd-1800.csv`} download>
                Download a sample CSV
              </a>
            </div>
          </TabsContent>

          <TabsContent value="tileset" className="mt-5">
            <form
              className="space-y-4"
              onSubmit={(e) => {
                e.preventDefault()
                onLoad({ kind: 'tileset', ...ts })
              }}
            >
              {(
                [
                  ['token', 'Access token', 'pk.eyJ1Ijoi…', 'A public token from Account › Tokens.'],
                  ['tileset', 'Tileset ID', 'mapbox://username.abc123', 'Shown on the tileset page in Mapbox Studio.'],
                  ['sourceLayer', 'Source layer', 'Defaults to the first layer', ''],
                  ['timeProp', 'Time field', 'time', 'Values like 18:40:00.'],
                  ['countProp', 'Count field', 'Optional, e.g. occ', 'Leave empty to count each point once.'],
                ] as const
              ).map(([key, label, ph, hint]) => (
                <div key={key} className="space-y-1.5">
                  <Label htmlFor={`ts-${key}`}>{label}</Label>
                  <Input
                    id={`ts-${key}`}
                    placeholder={ph}
                    value={ts[key]}
                    onChange={(e) => setTs({ ...ts, [key]: e.target.value })}
                    disabled={busy}
                    autoComplete="off"
                    spellCheck={false}
                    className={key === 'token' || key === 'tileset' ? 'font-mono text-[13px]' : undefined}
                  />
                  {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
                </div>
              ))}
              <div className="flex flex-wrap gap-2 pt-1">
                <Button type="submit" disabled={busy || !ts.token || !ts.tileset}>
                  Load tileset
                </Button>
                {NYPD_TILESET.token && (
                  <Button type="button" variant="ghost" disabled={busy} onClick={() => setTs({ ...NYPD_TILESET })}>
                    Fill in the NYPD example
                  </Button>
                )}
              </div>
              <p className="text-xs leading-relaxed text-muted-foreground">
                mapbR reads every point from the tileset’s tiles at its lowest zoom, up to {MAX_TILES} tiles, so it works best for one city or region.
              </p>
            </form>
          </TabsContent>
        </Tabs>

        {(loading || error) && (
          <div className="border-t border-rule px-6 py-4 text-sm" aria-live="polite">
            {error ? (
              <p role="alert" className="text-destructive">
                {error}
              </p>
            ) : (
              loading && (
                <p className="flex items-center gap-2 font-semibold">
                  <Loader2Icon className="size-4 animate-spin" aria-hidden="true" />
                  {loading.label}
                </p>
              )
            )}
          </div>
        )}
      </SheetContent>
    </Sheet>
  )
}
