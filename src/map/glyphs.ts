import TinySDF from '@mapbox/tiny-sdf'
import * as maplibregl from 'maplibre-gl'
import { PbfWriter } from 'pbf'

/**
 * Atlas lettering for the map. MapLibre only draws text from SDF glyph files,
 * so this renders condensed Archivo (already self-hosted for the UI) into
 * glyph PBFs in the browser and serves them through a custom protocol.
 * Names here are the style's text-font values.
 */
export const ATLAS_FONTS = {
  bold: 'Archivo Condensed Bold',
  semibold: 'Archivo Condensed Semibold',
  regular: 'Archivo Condensed Regular',
  italic: 'Archivo Condensed Italic',
} as const

const FACES: Record<string, { weight: string; style: string }> = {
  [ATLAS_FONTS.bold]: { weight: '700', style: 'normal' },
  [ATLAS_FONTS.semibold]: { weight: '600', style: 'normal' },
  [ATLAS_FONTS.regular]: { weight: '450', style: 'normal' },
  [ATLAS_FONTS.italic]: { weight: '500', style: 'italic' },
}
const FAMILY = "'Archivo Variable', Archivo, sans-serif"
export const GLYPH_URL = 'atlasglyphs://{fontstack}/{range}.pbf'

const renderers = new Map<string, Promise<TinySDF>>()

function renderer(fontstack: string) {
  const name = fontstack.split(',')[0].trim()
  const face = FACES[name] ?? FACES[ATLAS_FONTS.regular]
  let r = renderers.get(name)
  if (!r) {
    r = document.fonts
      .load(`${face.style} condensed ${face.weight} 24px ${FAMILY}`)
      .catch(() => [])
      .then(() => {
        const sdf = new TinySDF({ fontSize: 24, buffer: 3, radius: 8, cutoff: 0.25, fontFamily: FAMILY, fontWeight: face.weight, fontStyle: `${face.style} condensed` })
        // The shorthand above carries the width; set it directly too where supported.
        const ctx = (sdf as unknown as { ctx: CanvasRenderingContext2D & { fontStretch?: string } }).ctx
        if ('fontStretch' in ctx) ctx.fontStretch = 'condensed'
        return sdf
      })
    renderers.set(name, r)
  }
  return r
}

/* Glyph PBF: glyphs { stacks(1) { name(1) range(2) glyphs(3) { id bitmap width height left top advance } } } */
async function glyphRange(fontstack: string, start: number, end: number) {
  const sdf = await renderer(fontstack)
  const pbf = new PbfWriter()
  pbf.writeMessage(1, (_: null, p: PbfWriter) => {
    p.writeStringField(1, fontstack)
    p.writeStringField(2, `${start}-${end}`)
    for (let id = start; id <= end; id++) {
      if (id < 32) continue
      const g = sdf.draw(String.fromCharCode(id))
      p.writeMessage(
        3,
        (_: null, q: PbfWriter) => {
          q.writeVarintField(1, id)
          q.writeBytesField(2, new Uint8Array(g.data.buffer, g.data.byteOffset, g.data.length))
          q.writeVarintField(3, g.glyphWidth)
          q.writeVarintField(4, g.glyphHeight)
          q.writeSVarintField(5, Math.round(g.glyphLeft))
          q.writeSVarintField(6, Math.round(g.glyphTop - 27))
          q.writeVarintField(7, Math.max(0, Math.round(g.glyphAdvance)))
        },
        null,
      )
    }
  }, null)
  return pbf.finish()
}

let registered = false
export function registerAtlasGlyphs() {
  if (registered) return
  registered = true
  maplibregl.addProtocol('atlasglyphs', async (params) => {
    const m = params.url.match(/^atlasglyphs:\/\/(.+)\/(\d+)-(\d+)\.pbf$/)
    if (!m) throw new Error(`Bad glyph URL ${params.url}`)
    const bytes = await glyphRange(decodeURIComponent(m[1]), Number(m[2]), Number(m[3]))
    return { data: bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer }
  })
}
