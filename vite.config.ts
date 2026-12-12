import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

const base = process.env.VITE_BASE_PATH || '/'

export default defineConfig({
  base,
  // An update in another tab can retire the old offline cache. Keep the
  // multiplayer code available to players who chose to update later.
  build: { rollupOptions: { output: { inlineDynamicImports: process.env.VITE_STATIC === 'true' } } },
  server: {
    port: 5173,
    proxy: {
      '/play': { target: 'http://127.0.0.1:3000', ws: true },
      '/cast': 'http://127.0.0.1:3000',
    },
  },
  plugins: [
    react(),
    VitePWA({
      injectRegister: 'script-defer',
      // Authenticated previews need cookies even for a same-origin manifest.
      useCredentials: true,
      includeManifestIcons: false, // Already covered by the PNG glob below.
      manifest: {
        id: base,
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
      workbox: {
        globPatterns: ['index.html', '**/*.{js,css,woff2,svg,png,webp,ico}'],
        cleanupOutdatedCaches: true,
        // Let the current round finish before a new build takes over.
        skipWaiting: false,
        clientsClaim: true,
        // Keep a version-matched shell for offline use. Go to the network
        // first on navigation without storing invite codes in a runtime cache.
        directoryIndex: null,
        navigateFallback: null,
        runtimeCaching: [
          {
            // This callback runs inside sw.js at the app's base path.
            urlPattern: ({ request, url, sameOrigin }) =>
              sameOrigin &&
              request.mode === 'navigate' &&
              url.pathname === new URL('./', self.location.href).pathname,
            handler: 'NetworkOnly',
            options: {
              precacheFallback: { fallbackURL: base + 'index.html' },
            },
          },
        ],
      },
    }),
  ],
})
