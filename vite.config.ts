import react from '@vitejs/plugin-react'
import { createHash } from 'node:crypto'
import { copyFile, readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { defineConfig, transformWithEsbuild, type Plugin } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

const base = process.env.VITE_BASE_PATH || '/'
let outputDir: string
let release: string

// Pages has served empty 200 responses for individual scripts and styles.
// Keep the complete playable game in one document, including on the first
// visit before a service worker can protect it. Leave the Cast receiver alone.
const gameDocument: Plugin = {
  name: 'doodle-dash-document',
  apply: 'build',
  configResolved(config) {
    outputDir = resolve(config.root, config.build.outDir)
  },
  generateBundle: {
    order: 'post',
    async handler(_, bundle) {
      // The phone includes the score inline for offline play. The standalone
      // Cast receiver loads just the same dependency-free module on demand.
      const music = await transformWithEsbuild(await readFile('src/music.ts', 'utf8'), 'src/music.ts', {
        format: 'esm', target: 'es2018', minify: true,
      })
      this.emitFile({ type: 'asset', fileName: 'receiver-music.js', source: music.code })
      const page = bundle['index.html']
      const entry = Object.values(bundle).find((file) => file.type === 'chunk' && file.isEntry)
      const css = Object.values(bundle).find((file) => file.fileName.endsWith('.css'))
      if (page?.type !== 'asset' || entry?.type !== 'chunk' || css?.type !== 'asset') {
        throw new Error('Missing the game HTML, script or stylesheet')
      }
      const js = entry.code.replace(/<\/script/gi, '<\\/script')
      const styles = String(css.source).replace(/<\/style/gi, '<\\/style')
      const html = String(page.source)
        .replace(/<script type="module"[^>]* src="[^"]+"><\/script>/, '')
        .replace(/<link rel="stylesheet"[^>]*>/, () => `<style>${styles}</style>`)
        .replace('</body>', () => `<script type="module">${js}</script></body>`)
      if (
        !js || !styles || !html.includes(js) || !html.includes(styles) ||
        html.includes(entry.fileName) || html.includes(css.fileName) ||
        entry.imports.length || entry.dynamicImports.length
      ) {
        throw new Error('Expected one self-contained game document')
      }
      release = createHash('sha256').update(html).digest('hex').slice(0, 16)
      page.source = html.replace('<html lang="en">', `<html lang="en" data-build="${release}">`)
      delete bundle[entry.fileName]
      delete bundle[css.fileName]
      this.emitFile({ type: 'asset', fileName: 'play.html', source: page.source })
    },
  },
  // A cached empty worker can persist even with a unique query string.
  // Copy the finished worker after the PWA plugin injects its integrity data.
  closeBundle: {
    order: 'post',
    sequential: true,
    async handler() {
      if (release) await copyFile(resolve(outputDir, 'sw.js'), resolve(outputDir, 'sw-recovery.js'))
    },
  },
}

export default defineConfig({
  base,
  build: { rollupOptions: { output: { inlineDynamicImports: true } } },
  server: {
    port: 5173,
    proxy: {
      '/play': { target: 'http://127.0.0.1:3000', ws: true },
      '/cast': 'http://127.0.0.1:3000',
    },
  },
  plugins: [
    react(),
    gameDocument,
    {
      name: 'doodle-dash-receiver-dev',
      configureServer(server) {
        server.middlewares.use((request, _, next) => {
          if (request.url?.split('?')[0] === base + 'receiver-music.js') request.url = base + 'src/music.ts'
          next()
        })
      },
    },
    VitePWA({
      injectRegister: false,
      strategies: 'injectManifest',
      srcDir: 'src',
      filename: 'sw.ts',
      // Authenticated previews need cookies even for a same-origin manifest.
      useCredentials: true,
      includeManifestIcons: false, // Already covered by the PNG glob below.
      manifest: {
        id: base,
        related_applications: [{
          platform: 'webapp',
          url: base + 'manifest.webmanifest',
          id: new URL(base, 'https://chrisawad.github.io').href,
        }],
        name: 'Doodle Dash',
        short_name: 'Doodle Dash',
        description: 'Draw a secret word and race the clock to guess it with a friend.',
        lang: 'en',
        categories: ['games', 'entertainment'],
        start_url: base,
        scope: base,
        display: 'standalone',
        background_color: '#fff9eb',
        theme_color: '#fff9eb',
        icons: [
          { src: base + 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: base + 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: base + 'maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      injectManifest: {
        globPatterns: ['index.html', '*.png', 'manifest.webmanifest'],
        manifestTransforms: [
          async (entries) => {
            for (const entry of entries) {
              const bytes = await readFile(resolve(outputDir, entry.url))
              entry.integrity = 'sha256-' + createHash('sha256').update(bytes).digest('base64')
              if (entry.url === 'index.html') entry.revision = release
            }
            return { manifest: entries }
          },
        ],
      },
    }),
  ],
})
