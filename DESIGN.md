---
name: mapbR
description: A time-of-day pin wall laid over a printed street atlas.
colors:
  ink: "#1a1a1a"
  white: "#ffffff"
  paper: "#f2efe4"
  rule: "#e2ddcb"
  input-stroke: "#cfc9b2"
  muted-ink: "#5a5444"
  destructive: "#b3261e"
  map-land: "#f2e7ae"
  map-water: "#9cc6da"
  map-park: "#cfddb4"
  map-casing: "#d8c98a"
  map-label: "#4a4330"
  map-district-label: "#3a3325"
  map-water-label: "#2d6782"
  pin-1: "#ffffff"
  pin-2-4: "#f4c430"
  pin-5-9: "#f08a24"
  pin-10-24: "#d62828"
  pin-25-plus: "#8e1116"
  pinhole: "#2b2618"
typography:
  display:
    fontFamily: "'Archivo Variable', Archivo, system-ui, sans-serif"
    fontSize: "104px"
    fontWeight: 800
    lineHeight: 0.82
    letterSpacing: "-0.015em"
    fontFeature: "\"tnum\" 1"
    fontVariation: "\"wdth\" 68"
  headline:
    fontFamily: "'Archivo Variable', Archivo, system-ui, sans-serif"
    fontSize: "34px"
    fontWeight: 800
    lineHeight: 1
    letterSpacing: "-0.015em"
    fontFeature: "\"tnum\" 1"
    fontVariation: "\"wdth\" 68"
  title:
    fontFamily: "'Archivo Variable', Archivo, system-ui, sans-serif"
    fontSize: "28px"
    fontWeight: 800
    lineHeight: 1
    letterSpacing: "-0.015em"
    fontVariation: "\"wdth\" 68"
  body:
    fontFamily: "'Archivo Variable', Archivo, system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 400
    lineHeight: 1.43
    fontFeature: "\"tnum\" 1"
  body-long:
    fontFamily: "'Archivo Variable', Archivo, system-ui, sans-serif"
    fontSize: "15px"
    fontWeight: 400
    lineHeight: 1.625
  label:
    fontFamily: "'Archivo Variable', Archivo, system-ui, sans-serif"
    fontSize: "13px"
    fontWeight: 700
    lineHeight: 1.4
  caption:
    fontFamily: "'Archivo Variable', Archivo, system-ui, sans-serif"
    fontSize: "12px"
    fontWeight: 400
    lineHeight: 1.33
  grid-letter:
    fontFamily: "'Archivo Variable', Archivo, system-ui, sans-serif"
    fontSize: "11px"
    fontWeight: 700
    lineHeight: 1
  map-district:
    fontFamily: "'Archivo Variable', Archivo, sans-serif"
    fontSize: "22px"
    fontWeight: 700
    lineHeight: 1
    letterSpacing: "0.42em"
    fontVariation: "\"wdth\" 75"
rounded:
  chip: "3px"
  sm: "0.24rem"
  md: "0.32rem"
  lg: "0.4rem"
  full: "9999px"
spacing:
  xs: "6px"
  sm: "12px"
  md: "20px"
  lg: "24px"
  map-margin: "18px"
  top-bar: "56px"
  legend-width: "360px"
  timeline-height: "144px"
  transport-width: "280px"
components:
  button-primary:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.white}"
    typography: "{typography.label}"
    rounded: "{rounded.lg}"
    height: "36px"
    padding: "0 12px"
  button-outline:
    backgroundColor: "{colors.white}"
    textColor: "{colors.ink}"
    typography: "{typography.label}"
    rounded: "{rounded.lg}"
    height: "36px"
    padding: "0 12px"
  button-outline-hover:
    backgroundColor: "{colors.paper}"
  play-button:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.white}"
    rounded: "{rounded.full}"
    size: "52px"
  nav-tab-active:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    padding: "6px 10px"
  nav-tab:
    backgroundColor: "{colors.white}"
    textColor: "{colors.muted-ink}"
    rounded: "{rounded.md}"
    padding: "6px 10px"
  grid-code-chip:
    backgroundColor: "{colors.white}"
    textColor: "{colors.ink}"
    typography: "{typography.grid-letter}"
    rounded: "{rounded.chip}"
    width: "26px"
  input-field:
    backgroundColor: "{colors.white}"
    textColor: "{colors.ink}"
    rounded: "{rounded.lg}"
    height: "32px"
    padding: "4px 10px"
  map-overlay-card:
    backgroundColor: "{colors.white}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    padding: "12px"
  legend-panel:
    backgroundColor: "{colors.white}"
    textColor: "{colors.ink}"
    width: "{spacing.legend-width}"
    padding: "20px 24px"
---

# Design System: mapbR

## Overview

**Creative North Star: "The Pin Wall"**

mapbR is a pinboard hung over a printed street atlas. The basemap is the atlas: pale block-yellow land, flat blue water, sage parks, white streets, an A–H / 1–6 margin grid, and condensed, widely tracked capitals for places. Over it, every location active at the current minute is a pushpin, and the hour before leaves a trail of pinholes. The shell around the map is plain ink on white, ruled like the frame of a printed page, so the atlas and the pins carry all the colour.

Density is that of a reference sheet, not a dashboard: one huge condensed clock, one count, a five-step pin key, a short ranked list of grid squares, and a 24-hour histogram along the bottom. Numbers are set in condensed Archivo with tabular figures and update in place. The one authored motion is the pin drop; everything else either holds still or moves only to keep a list in order.

**Key Characteristics:**
- Ink-on-white shell with 1px ink frame lines and warm hairline rules inside panels.
- Printed-atlas basemap with its own palette and condensed Archivo map lettering.
- Pin colours are data, quarantined to the map, the pin key and nothing else.
- Condensed (68% width), extra-bold Archivo for every displayed number and the wordmark.
- One signature motion: pins drop a few pixels with a tightening shadow.

## Colors

Three separate palettes that never mix: the ink shell, the atlas basemap, and the pin data ramp.

### Primary
- **Press Ink** (ink): text, the 1px frame lines around header, legend and timeline, primary buttons, the play button, the playhead and the played part of the histogram. Focus outlines are ink.

### Neutral
- **Sheet White** (white): every shell surface: top bar, legend panel, timeline, sheets, map overlays and the map's grid margins.
- **Atlas Paper** (paper): quiet fills: the active nav tab, hover rows, the "Example" badge, muted and secondary surfaces.
- **Hairline Rule** (rule): dividers inside panels, sheet header borders, the hour-total flag, zoom-control separators.
- **Field Stroke** (input-stroke): input and select borders, scrollbar thumb.
- **Faded Ink** (muted-ink): secondary text, captions, inactive nav, hint lines.
- **Error Red** (destructive): load and validation errors only.

### Atlas (basemap only)
- **Block Yellow Land** (map-land): the land fill. It also appears in the shell as the text-selection highlight and the CSV drop zone's drag-over fill, the two places the shell borrows the map's ground.
- **Flat Water** (map-water) with **Deep Water Lettering** (map-water-label): water fills and italic water names.
- **Park Sage** (map-park): parks, grass, wood, cemeteries and pitches.
- **Street Casing** (map-casing): the edge under white major roads. Streets themselves are white.
- **Atlas Lettering** (map-label): neighbourhood, town and city names, haloed in land yellow and set at 70–82% opacity so they sit back in the print.
- **District Lettering** (map-district-label): borough and district names, the one darker, fully opaque lettering on the map, haloed 4.5px in land yellow at 0.92.

### Pin ramp (data only)
- **Pin White, Pin Yellow, Pin Orange, Pin Red, Pin Oxblood** (pin-1 through pin-25-plus): fill colour of a pin by how many occurrences stand at that location in the window: 1, 2–4, 5–9, 10–24, 25+. Every pin head has a 1px ink stroke.
- **Pinhole Brown** (pinhole): 1.5px squares where pins stood in the hour before, drawn at six fading alphas by age (0.60 newest to 0.14 oldest).

### Named Rules
**The Quarantine Rule.** Pin colours live only on the map and in the pin key. No button, badge, chart bar or state in the shell may use white-to-oxblood as a colour signal.

**The Ink Frame Rule.** The shell's outer seams (under the top bar, above the timeline, left of the legend, around sheets and map overlays) are 1px ink. Seams inside a panel are hairline rule. Two weights of line, never a third.

## Typography

**Display Font:** Archivo Variable (with Archivo, system-ui)
**Body Font:** Archivo Variable
**Label/Mono Font:** Archivo at body width for labels; the system mono only for tokens and tileset IDs typed into the data form.

**Character:** One family at two widths. Condensed extra-bold Archivo (the atlas cut) carries every number the reader watches and the wordmark; normal-width Archivo carries everything said in sentences. Tabular figures are on globally, so counts never jitter as they update.

### Hierarchy
- **Display** (800, 104px, 0.82, 68% width): the current time in the legend. 44px on the phone time card.
- **Headline** (800, 34px, 1, 68% width): the minute's count beside its unit line.
- **Title** (800, 28px, 1, 68% width): the wordmark and sheet titles ("Bring your data", "Guide").
- **Body** (400, 14px, 1.43): controls, list rows, popups. Busiest-square counts step up to 15px bold.
- **Body Long** (400, 15px, 1.625): Guide prose, capped at 60ch.
- **Label** (700, 13px): section heads in the legend ("Pins per location", "Busiest squares at …"); 600 weight for buttons and selects.
- **Caption** (400, 12–13px): unit lines, hints, data credits, histogram hour ticks (11.5px, 600).
- **Grid Letter** (700, 11px): the map margin letters and numbers, and the square-code chips.

### Map lettering
All map text is condensed Archivo in uppercase, rendered in the browser (MapLibre glyphs built from the self-hosted face, and canvas text for districts), so the atlas speaks in the same family as the shell. The ladder, largest first:
- **District** (700, 13–22px by zoom, 0.42em tracking): boroughs and districts, drawn on the pin canvas above the pins, gone above zoom 15. Placement is whole or nothing: a district is dropped, never clipped, if it would collide with another district, sit under a map overlay marked `data-map-obstacle` (the phone time card, the zoom stack), run past the map edge, or reach under the 18px margin index.
- **City** (700, 12–15px, 0.26em), **Town** (600, 11px, 0.18em), **Neighbourhood** (600, 11–13px, 0.16em): the basemap's place labels, beneath the pins.
- **Water** (500 italic, 12px, 0.08em): deep-water lettering haloed in water blue, along lines or at points.
- **Street** (450, 10.5px, untracked, sentence case): along the street, haloed in white.

### Named Rules
**The Atlas Cut Rule.** Condensed width (68%) is reserved for numbers the reader tracks, the wordmark and sheet titles. Sentences, buttons and labels stay at normal width.

**The Map Caps Rule.** Uppercase, widely tracked lettering (0.08–0.42em) is the atlas's own voice for place and water names on the map. Tracking grows with the size of the place: districts widest, neighbourhoods tightest. The shell sets its text in sentence case.

## Layout

A fixed three-row frame filling the viewport: a 56px top bar, the map stage, and a 144px timeline strip. On large screens the stage splits into the map (flexible) and a 360px legend panel on the right. The timeline splits into a 280px transport block (play button, speed and step selects) and the full-width histogram.

The map carries an 18px white margin band on its top and left edges, ruled in ink, holding the grid letters A–H and numbers 1–6; the grid itself is drawn at 20% ink over the atlas. Legend content stacks with 20px gaps inside 24px side padding, separated by hairline rules.

Below 1024px the legend panel leaves the frame: a white time card (44px clock, count, "Legend" link) floats over the map's top-left corner and opens the full legend as a bottom sheet. Below 768px the top bar collapses the dataset switch into that sheet, Guide becomes an icon button and the button labels drop to icons; the timeline stacks transport above the histogram.

## Elevation & Depth

The shell is flat: panels sit edge to edge, separated by ink lines, not shadows. Depth is reserved for things that float over the map, and for the pins themselves. Shadows are soft, ink-tinted and short.

### Shadow Vocabulary
- **Map control** (`box-shadow: 0 2px 6px rgba(26,26,26,0.12)`): the zoom stack.
- **Map card** (`box-shadow: 0 4px 12px rgba(26,26,26,0.14)`): the phone time card.
- **Map popup** (`box-shadow: 0 6px 16px rgba(26,26,26,0.16)`): the pin popup.
- **Pin shadow** (canvas, `rgba(59,47,18,0.42)` blurred 1.2px, offset 1.2px right and 2px down at rest): one soft shadow under each pin head, the same disc as the head.

### Named Rules
**The Flat Frame Rule.** Nothing in the shell frame casts a shadow. Only objects lying on the map (overlays and pins) lift off it.

## Shapes

Corners are barely softened: 0.4rem on buttons, inputs and selects; about 5px on overlays, nav tabs and list chips; 3px on the square-code chips and the playhead flag. The play button and pin heads are the only true circles. Pins are flat discs with an ink stroke, never teardrops or icons. The wordmark's mark is a pushpin in profile: an ink disc on a short round-capped stem.

## Components

### Buttons
Plain and weighted by ink.
- **Shape:** gently softened (0.4rem), 36px tall in the top bar, 600 weight.
- **Primary:** ink fill, white text ("Share"). Hover lightens the ink to 80%.
- **Outline:** white with a 1px ink border in the top bar ("Bring your data"); hover fills with paper. Elsewhere outline buttons take the rule-coloured border.
- **Ghost:** no fill; paper on hover (the phone Guide icon).
- **Focus:** 2px ink outline, 2px offset.

### Play button
The primary action of the whole app: a 52px ink circle (48px on phones) with a filled white play or pause glyph. Hover scales to 1.04, press to 0.95; disabled drops to 40% opacity.

### Chips
- **Square code:** a 26px-wide 1px-ink-bordered chip with the grid letter and number ("E5"), 11px bold. Used in busiest-square rows and the pin popup.
- **Example badge:** paper fill, faded-ink 11px semibold text, 4px corners.

### Cards / Containers
- **Legend panel:** white, 1px ink left edge, 20px/24px padding, sections divided by hairline rules.
- **Map overlays** (popup, time card, zoom stack): white, 1px ink border, ~5px corners, soft ink shadow (see Elevation).
- **Sheets** (Bring your data, Guide): slide from the right on desktop (440px and 520px), from the bottom for the phone legend; 1px ink edge; header ruled in hairline under a condensed title.
- **Notes:** the CSV requirements box uses a hairline border; the empty-window note uses a paper fill.

### Inputs / Fields
- **Style:** 1px field-stroke border on white, 0.4rem corners, 32px tall (selects 36px in the top bar, 28px in the timeline).
- **Focus:** ink border with a 3px half-ink ring, plus the global 2px ink outline.
- **Error:** destructive border and ring.
- **Drop zone:** a solid 1px field-stroke box on half-strength paper; on drag-over the border turns ink and the fill turns land yellow.

### Navigation
Two text tabs, Map and Guide, 14px semibold. The current tab has a paper fill and ink text; the other is faded ink and gains paper on hover.

### Busiest squares list
Five 36px rows: square chip, place name, bold count, each row ruled below. A square takes its name from the nearest neighbourhood-scale place on the basemap (within about a square and a quarter of its centre of activity), falling back to a borough or city name; a square with no near name shows the code chip alone, never an invented label. Clicking flies the map to that square. When ranks change, rows slide to their new positions (0.28s, cubic-bezier(0.16, 1, 0.3, 1)); with reduced motion they swap in place.

### Timeline histogram
48 half-hour bars across the day: ink up to the playhead, pale warm grey after it. A 2px ink playhead carries an ink time flag above and a white hour-total flag ("18:00–19:00 · 81,738") beside it. Hour ticks every three hours (00–24) below. The whole strip is one slider: drag or click to seek; arrows step, Shift+arrows and Page keys move an hour.

### Pins (signature)
Drawn on a canvas over the map, sized by step (3 / 4.2 / 5.6 / 7.2 / 9.2px radius at zoom 12, scaling with zoom), filled from the pin ramp, stroked 1px ink, larger pins drawn last. Hovering a pin rings it in 1.5px ink; clicking opens the popup with the square chip, place name (nearest neighbourhood within 2.5km, else borough or city, else none), count and time.

**Draw order** on the pin canvas, bottom to top: the 20% ink grid, pinholes, pins, the hover ring, district lettering, the margin index. District names ride above the pins so the wall never buries where it is; every other map name sits beneath.

**The drop.** Each new window re-pins the wall: arriving pins fall 11px into place with a cubic ease-out while their shadow slides in under them and tightens, fading up as they land. During playback the drop lasts 85% of a tick (90–300ms) with up to 60ms of stagger; the first pinning of a dataset drops over 520ms spread across 900ms. With reduced motion, pins appear in place.

## Do's and Don'ts

### Do:
- **Do** keep the shell ink on white and let the atlas and pins supply colour.
- **Do** use 1px ink for frame seams and hairline rule for seams inside a panel.
- **Do** set every tracked number in condensed Archivo with tabular figures, and update it in place.
- **Do** name places on the map in the atlas's tracked condensed capitals, haloed in the colour they sit on (land yellow, or water blue for water names).
- **Do** name squares and pins from the neighbourhood scale first; leave the code chip alone when no place is near.
- **Do** keep the pin drop as the only authored motion; anything else that moves does so to keep order, and reduced motion swaps instantly.
- **Do** reference map squares by their atlas grid code (letter + number) wherever a location is listed.

### Don't:
- **Don't** use pin colours (white, yellow, orange, red, oxblood) anywhere in the shell.
- **Don't** put a dark basemap under the pins, or float the time slider or data form in a card over the map; they live in the frame.
- **Don't** cast shadows from the shell frame; only map overlays and pins lift.
- **Don't** draw pins as teardrop markers or icons; they are flat stroked discs.
- **Don't** set sentences, buttons or labels in the condensed atlas cut.
