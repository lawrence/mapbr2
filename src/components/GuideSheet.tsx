import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet'

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
}

const rows = [
  ['40.76871', '-73.96623', '12:03:00', '1'],
  ['40.76871', '-73.96623', '12:10:01', '1'],
  ['40.75896', '-73.98520', '19:09:00', '3'],
]

export function GuideSheet({ open, onOpenChange }: Props) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full gap-0 border-ink sm:max-w-[520px]">
        <SheetHeader className="border-b border-rule px-6 pt-6 pb-4">
          <SheetTitle className="font-atlas text-[28px] font-extrabold">Guide</SheetTitle>
          <SheetDescription>How mapbR reads a day, and how to bring your own.</SheetDescription>
        </SheetHeader>
        <div className="min-h-0 flex-1 space-y-7 overflow-y-auto px-6 py-6 text-[15px] leading-relaxed">
          <section>
            <h3 className="text-base font-bold">What mapbR does</h3>
            <p className="mt-1.5 max-w-[60ch] text-muted-foreground">
              mapbR drops every date and keeps only the time of day, then pins each location at the minute things happened there. Play the day to watch a city
              fill and empty; the pinholes show where pins stood in the hour before.
            </p>
          </section>
          <section>
            <h3 className="text-base font-bold">Shape your CSV</h3>
            <p className="mt-1.5 max-w-[60ch] text-muted-foreground">
              One row per occurrence, or one row per place and time with a count. Keep each cell to a single value: split a row that lists several times into
              one row per time.
            </p>
            <table className="mt-3 w-full border-collapse text-left text-[13px] tabular-nums">
              <thead>
                <tr className="border-b border-ink">
                  {['lat', 'lon', 'time', 'count'].map((h) => (
                    <th key={h} className="py-1.5 pr-3 font-bold">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.join()} className="border-b border-rule">
                    {r.map((c, i) => (
                      <td key={i} className="py-1.5 pr-3 text-muted-foreground">
                        {c}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="mt-2 text-[13px] text-muted-foreground">Times can carry seconds; mapbR then offers 1- and 10-second steps.</p>
          </section>
          <section>
            <h3 className="text-base font-bold">Use a Mapbox tileset</h3>
            <ol className="mt-1.5 max-w-[60ch] list-decimal space-y-1.5 pl-5 text-muted-foreground">
              <li>In Mapbox Studio, open Tilesets › New tileset and upload the CSV.</li>
              <li>Copy the tileset ID (mapbox://username.abc123) and the source layer name from the tileset page.</li>
              <li>Create a public token under Account › Tokens.</li>
              <li>Open Bring your data › Mapbox tileset and fill in the fields. The count field is the numeric column, such as occ.</li>
            </ol>
          </section>
          <section>
            <h3 className="text-base font-bold">Share a map</h3>
            <p className="mt-1.5 max-w-[60ch] text-muted-foreground">
              Share copies a link holding the data source, the time, the step and the view. A tileset or a CSV loaded from a URL travels with the link; a file from
              your computer stays on your computer, so its link shares the view only.
            </p>
          </section>
          <section>
            <h3 className="text-base font-bold">The example</h3>
            <p className="mt-1.5 max-w-[60ch] text-muted-foreground">
              NYPD Complaint Data Historic from NYC Open Data: complaints reported in 2013–15, with dates removed and counted by the minute and place they were
              reported. Reports cluster on the hour and half hour, which is how times get written down, not necessarily when things happened.
            </p>
          </section>
          <section>
            <h3 className="text-base font-bold">About</h3>
            <p className="mt-1.5 max-w-[60ch] text-muted-foreground">
              mapbR began during an independent study as a rework of a Mapbox tutorial, to stop writing a new page for every map. This version renders with MapLibre
              on an OpenFreeMap basemap and runs entirely in the browser.
            </p>
          </section>
        </div>
      </SheetContent>
    </Sheet>
  )
}
