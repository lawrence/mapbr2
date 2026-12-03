import fs from 'node:fs'
import path from 'node:path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'

/**
 * MapLibre 6 runs its tile worker from a separate ES module. Vite's dev
 * transform injects its HMR client into anything it serves from node_modules,
 * which breaks inside a Web Worker, so the file is served and emitted as-is.
 */
function maplibreWorker(): Plugin {
  const file = 'maplibre-gl-worker.mjs'
  const src = path.resolve(__dirname, 'node_modules/maplibre-gl/dist', file)
  return {
    name: 'maplibre-worker',
    configureServer(server) {
      server.middlewares.use(`/${file}`, (_req, res) => {
        res.setHeader('Content-Type', 'text/javascript')
        res.end(fs.readFileSync(src))
      })
    },
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: file, source: fs.readFileSync(src) })
    },
  }
}

// Served from the mapbr2.lare.me custom domain on GitHub Pages, so assets live at the root.
export default defineConfig({
  base: '/',
  plugins: [react(), tailwindcss(), maplibreWorker()],
  // Pre-bundling rewrites MapLibre's module; load the published build as-is.
  optimizeDeps: { exclude: ['maplibre-gl'] },
  // MapLibre is ~1.1 MB of the single app bundle; one chunk is fine for a one-screen tool.
  build: { chunkSizeWarningLimit: 1900 },
  resolve: {
    alias: { '@': path.resolve(__dirname, './src') },
  },
})
