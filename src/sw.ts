/// <reference lib="webworker" />
export {}

interface Asset {
  url: string
  revision: string
  integrity: string
}
declare const self: ServiceWorkerGlobalScope & { __WB_MANIFEST: Asset[] }

// Only the game document is needed to play. Manifest and home-screen icons
// are useful offline, but a missing icon must never prevent an update.
const files = self.__WB_MANIFEST.filter((entry) => entry.integrity)
const page = files.find((entry) => entry.url === 'index.html')!
const scope = self.registration.scope
const prefix = 'doodle-dash:' + scope + ':'
const cacheName = prefix + page.revision
const index = new URL(page.url, scope).href
const extras = new Map(files.filter((file) => file !== page).map((file) => [new URL(file.url, scope).href, file]))

async function download(file: Asset, path = file.url) {
  // A zero-byte 200 and an older edge response must both fail installation.
  const response = await fetch(new URL(path, scope), {
    integrity: file.integrity,
    cache: 'reload',
    signal: AbortSignal.timeout(8000),
  })
  if (!response.ok || !(await response.clone().blob()).size) throw new Error('Incomplete download')
  return response
}

async function downloadGame() {
  // The root and recovery document are byte-identical to index.html.
  for (const path of [page.url, 'play.html', './']) {
    try {
      return await download(page, path)
    } catch {
      // Try another path without weakening the expected integrity check.
    }
  }
  throw new Error('No complete game available')
}

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(cacheName)
    await cache.put(index, await downloadGame())
    await Promise.allSettled([...extras].map(async ([url, file]) => cache.put(url, await download(file))))
  })())
})

self.addEventListener('message', (event) => {
  if (event.data?.type === 'DD_VERSION') event.ports[0]?.postMessage(page.revision)
  if (event.data?.type === 'SKIP_WAITING') event.waitUntil(self.skipWaiting())
})

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    await self.clients.claim()
    // Never clear another game on this origin or remove the working copy
    // during a download. Retire only this app's older versions on activation.
    for (const key of await caches.keys()) {
      if ((key.startsWith(prefix) && key !== cacheName) || key === 'workbox-precache-v2-' + scope) {
        await caches.delete(key)
      }
    }
  })())
})

async function openGame() {
  const cache = await caches.open(cacheName).catch(() => undefined)
  const local = await cache?.match(index).catch(() => undefined)
  if (local) return local
  try {
    const game = await downloadGame()
    await cache?.put(index, game.clone()).catch(() => {})
    return game
  } catch {
    // Eviction may coincide with a release. Only use a complete newer
    // document as a last resort, without saving it as the old version.
    try {
      const fresh = await fetch(new URL('play.html', scope), { cache: 'reload', signal: AbortSignal.timeout(8000) })
      const html = await fresh.clone().text()
      if (fresh.ok && html.includes('data-build="') && html.trimEnd().endsWith('</html>')) return fresh
    } catch {
      // No working copy and no network.
    }
    return new Response(
      '<meta name="viewport" content="width=device-width"><p>Doodle Dash needs a connection to finish loading.</p>' +
      '<a href="play.html">Try again online</a>',
      { headers: { 'Content-Type': 'text/html; charset=utf-8' }, status: 503 },
    )
  }
}

self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET') return
  const url = new URL(request.url)
  url.search = ''
  // Keep invites out of the cache and the receiver and repair page independent.
  if (request.mode === 'navigate' && (url.href === scope || url.href === index)) {
    event.respondWith(openGame())
  } else if (extras.has(request.url)) {
    event.respondWith(caches.match(request, { cacheName }).then((saved) => saved ?? fetch(request)))
  }
})
