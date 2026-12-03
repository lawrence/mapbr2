---
version: 1
slug: "src-app-tsx"
primary_target: "src/App.tsx"
related_targets: ["index.html"]
---

# Surface: mapbR map app (main screen)

Mode: Operate. Audience: portfolio visitors arriving cold and data owners with time-stamped coordinates (equal weight). Job: read where things happen at each time of day, scrub or play the day, bring a CSV or Mapbox tileset, share the result. Constraints: static GitHub Pages, no backend; CSV parsed in the browser; the NYPD example lives in Mapbox tileset 12parkl.61uo1wcn.

Memorable moment: the day already playing on arrival, pins dropping onto the atlas and leaving pinholes behind.

Unresolved: share mechanism for CSV-only maps; Mapbox terms for rendering its vector tiles in MapLibre.

## Direction contract

THESIS: The map is a pin wall. Every location at the current minute is a pushpin; playing the day re-pins the wall and leaves pinholes where earlier minutes stood. It refuses the category default of a dark basemap under a floating form and slider card.

OWN-WORLD: A printed street atlas: pale block-yellow land (#F2E7AE), water #9CC6DA, parks #CFDDB4, white streets, lettered A-H / numbered 1-6 margin grid. Shell is ink #1A1A1A on white with hairline rules, Archivo with condensed widths and tabular figures. Pin colours (white, yellow, orange, red, oxblood) live only in data: flat heads, one soft offset shadow.

STORY: A visitor lands on the NYPD example already playing, reads when and where complaints cluster, pauses or scrubs, clicks a busy square to fly there, then brings a CSV or tileset and copies a share link.

FIRST VIEWPORT: 56px top bar (wordmark, dataset select, Map/Guide, Bring your data, Share). Atlas map fills the left with its margin grid; a 360px legend panel on the right holds the time at ~104px condensed, the minute's count, the five pin steps, the pinhole note, and busiest squares with grid codes. A 144px bottom strip holds play/pause (primary action), speed and step, and the 24-hour histogram with an ink playhead and hour total.

FORM: Pin Wall, candidate 7 of 7 on my ordered list, seed:a502cddfe6b7f7da. Signature interaction: re-pinning, where arriving pins fall a few pixels with an eased-out drop and tightening shadow and departing pins leave pinholes that trail the hour before, fading in six bands by age. (Amended after the finish review: a whole day of the NYPD example is 1.1M pinholes, which covers every block and erases the signal; the hour-long trail keeps where it was just busy readable.) Motion grammar: one authored drop per tick; numbers update in place; reduced motion swaps instantly.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
