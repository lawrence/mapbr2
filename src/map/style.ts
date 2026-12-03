import type { FilterSpecification, StyleSpecification } from 'maplibre-gl'
import { ATLAS_FONTS, GLYPH_URL } from './glyphs'

/** Street-atlas palette: block-yellow land, flat blue water, white streets. */
export const ATLAS = {
  land: '#F2E7AE',
  water: '#9CC6DA',
  park: '#CFDDB4',
  street: '#FFFFFF',
  casing: '#D8C98A',
  rail: '#9A8E6C',
  label: '#4A4330',
  waterLabel: '#2D6782',
  halo: '#F2E7AE',
}

const FONT_BOLD = [ATLAS_FONTS.bold]
const FONT_SEMI = [ATLAS_FONTS.semibold]
const FONT_REG = [ATLAS_FONTS.regular]
const FONT_IT = [ATLAS_FONTS.italic]

const roads = (classes: string[]): FilterSpecification => ['match', ['get', 'class'], classes, true, false]

export const atlasStyle: StyleSpecification = {
  version: 8,
  glyphs: GLYPH_URL,
  sources: {
    omt: { type: 'vector', url: 'https://tiles.openfreemap.org/planet', attribution: '<a href="https://openfreemap.org">OpenFreeMap</a> © <a href="https://www.openmaptiles.org/">OpenMapTiles</a> © <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' },
  },
  layers: [
    { id: 'land', type: 'background', paint: { 'background-color': ATLAS.land } },
    {
      id: 'park',
      type: 'fill',
      source: 'omt',
      'source-layer': 'park',
      paint: { 'fill-color': ATLAS.park },
    },
    {
      id: 'landcover-green',
      type: 'fill',
      source: 'omt',
      'source-layer': 'landcover',
      filter: ['match', ['get', 'class'], ['grass', 'wood', 'farmland'], true, false],
      paint: { 'fill-color': ATLAS.park, 'fill-opacity': 0.85 },
    },
    {
      id: 'landuse-cemetery',
      type: 'fill',
      source: 'omt',
      'source-layer': 'landuse',
      filter: ['match', ['get', 'class'], ['cemetery', 'stadium', 'pitch'], true, false],
      paint: { 'fill-color': ATLAS.park, 'fill-opacity': 0.7 },
    },
    {
      id: 'aeroway',
      type: 'fill',
      source: 'omt',
      'source-layer': 'aeroway',
      paint: { 'fill-color': '#E8DDA3' },
    },
    {
      id: 'water',
      type: 'fill',
      source: 'omt',
      'source-layer': 'water',
      paint: { 'fill-color': ATLAS.water },
    },
    {
      id: 'waterway',
      type: 'line',
      source: 'omt',
      'source-layer': 'waterway',
      paint: { 'line-color': ATLAS.water, 'line-width': ['interpolate', ['linear'], ['zoom'], 10, 0.6, 15, 2] },
    },
    {
      id: 'road-minor',
      type: 'line',
      source: 'omt',
      'source-layer': 'transportation',
      filter: roads(['minor', 'service', 'tertiary']),
      minzoom: 11,
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: {
        'line-color': ATLAS.street,
        'line-width': ['interpolate', ['exponential', 1.6], ['zoom'], 11, 0.35, 14, 1.6, 17, 7],
        'line-opacity': ['interpolate', ['linear'], ['zoom'], 11, 0.6, 13, 1],
      },
    },
    {
      id: 'road-major-casing',
      type: 'line',
      source: 'omt',
      'source-layer': 'transportation',
      filter: roads(['primary', 'secondary', 'trunk', 'motorway']),
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: {
        'line-color': ATLAS.casing,
        'line-width': ['interpolate', ['exponential', 1.5], ['zoom'], 9, 0.8, 13, 3.4, 17, 14],
      },
    },
    {
      id: 'road-major',
      type: 'line',
      source: 'omt',
      'source-layer': 'transportation',
      filter: roads(['primary', 'secondary', 'trunk', 'motorway']),
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: {
        'line-color': ATLAS.street,
        'line-width': ['interpolate', ['exponential', 1.5], ['zoom'], 9, 0.4, 13, 2.2, 17, 11],
      },
    },
    {
      id: 'rail',
      type: 'line',
      source: 'omt',
      'source-layer': 'transportation',
      filter: roads(['rail', 'transit']),
      minzoom: 11,
      paint: { 'line-color': ATLAS.rail, 'line-width': 0.8, 'line-dasharray': [3, 2], 'line-opacity': 0.55 },
    },
    {
      id: 'water-name-line',
      type: 'symbol',
      source: 'omt',
      'source-layer': 'water_name',
      filter: ['==', ['geometry-type'], 'LineString'],
      layout: { 'text-field': ['get', 'name:en'], 'text-font': FONT_IT, 'text-size': 12, 'text-letter-spacing': 0.08, 'symbol-placement': 'line' },
      paint: { 'text-color': ATLAS.waterLabel, 'text-halo-color': ATLAS.water, 'text-halo-width': 1 },
    },
    {
      id: 'water-name-point',
      type: 'symbol',
      source: 'omt',
      'source-layer': 'water_name',
      filter: ['==', ['geometry-type'], 'Point'],
      layout: { 'text-field': ['get', 'name:en'], 'text-font': FONT_IT, 'text-size': 12, 'text-letter-spacing': 0.08 },
      paint: { 'text-color': ATLAS.waterLabel, 'text-halo-color': ATLAS.water, 'text-halo-width': 1 },
    },
    {
      id: 'road-name',
      type: 'symbol',
      source: 'omt',
      'source-layer': 'transportation_name',
      minzoom: 14,
      layout: {
        'text-field': ['coalesce', ['get', 'name:en'], ['get', 'name']],
        'text-font': FONT_REG,
        'text-size': 10.5,
        'symbol-placement': 'line',
      },
      paint: { 'text-color': '#6B6248', 'text-halo-color': ATLAS.street, 'text-halo-width': 1.4 },
    },
    {
      id: 'place-hood',
      type: 'symbol',
      source: 'omt',
      'source-layer': 'place',
      filter: ['match', ['get', 'class'], ['neighbourhood', 'quarter'], true, false],
      minzoom: 12.5,
      layout: {
        'text-field': ['upcase', ['coalesce', ['get', 'name:en'], ['get', 'name']]],
        'text-font': FONT_SEMI,
        'text-size': ['interpolate', ['linear'], ['zoom'], 13, 11, 16, 13],
        'text-letter-spacing': 0.16,
        'text-max-width': 8,
      },
      paint: { 'text-color': ATLAS.label, 'text-opacity': 0.82, 'text-halo-color': ATLAS.halo, 'text-halo-width': 1.4 },
    },
    {
      id: 'place-town',
      type: 'symbol',
      source: 'omt',
      'source-layer': 'place',
      filter: ['match', ['get', 'class'], ['town', 'village'], true, false],
      minzoom: 11.5,
      layout: {
        'text-field': ['upcase', ['coalesce', ['get', 'name:en'], ['get', 'name']]],
        'text-font': FONT_SEMI,
        'text-size': 11,
        'text-letter-spacing': 0.18,
      },
      paint: { 'text-color': ATLAS.label, 'text-opacity': 0.7, 'text-halo-color': ATLAS.halo, 'text-halo-width': 1.4 },
    },
    {
      id: 'place-city',
      type: 'symbol',
      source: 'omt',
      'source-layer': 'place',
      filter: ['==', ['get', 'class'], 'city'],
      layout: {
        'text-field': ['upcase', ['coalesce', ['get', 'name:en'], ['get', 'name']]],
        'text-font': FONT_BOLD,
        'text-size': ['interpolate', ['linear'], ['zoom'], 9, 12, 13, 15],
        'text-letter-spacing': 0.26,
      },
      paint: { 'text-color': ATLAS.label, 'text-opacity': 0.75, 'text-halo-color': ATLAS.halo, 'text-halo-width': 1.6 },
    },
  ],
}
