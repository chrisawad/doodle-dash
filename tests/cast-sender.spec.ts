import { expect, test } from '@playwright/test'

// Chromium treats *.localhost as a secure loopback origin. This exercises the
// same-origin WebSocket and media POST while substituting only the Cast SDK.
test.use({ serviceWorkers: 'block' })

test('the sender loads the room’s live video, then disconnects the receiver', async ({
  page,
  request,
  baseURL,
}) => {
  const app = new URL(baseURL!)
  app.hostname = 'doodle.localhost'
  const trace: { options?: unknown; media?: unknown; userGesture?: boolean; stopped?: boolean } = {}
  await page.exposeFunction('recordCast', (data: object) => Object.assign(trace, data))
  await page.addInitScript(() => {
    if (!('PresentationRequest' in window)) Object.assign(window, { PresentationRequest: class {} })
  })
  await page.route('https://www.gstatic.com/cv/js/sender/v1/cast_sender.js?loadCastFramework=1', (route) =>
    route.fulfill({
      contentType: 'application/javascript',
      body: `
      const context = {
        setOptions(options) { recordCast({ options }) },
        addEventListener(type, callback) { this.onSession = callback },
        async requestSession() { await recordCast({ userGesture: navigator.userActivation.isActive }) },
        getCurrentSession() { return { loadMedia: request => recordCast({ media: request.media }) } },
        endCurrentSession(stopped) {
          recordCast({ stopped })
          this.onSession({ sessionState: 'SESSION_ENDED' })
        }
      }
      window.cast = { framework: {
        CastContext: { getInstance: () => context },
        CastContextEventType: { SESSION_STATE_CHANGED: 'sessionstatechanged' }
      }}
      // Chromium's headless shell omits the chrome namespace.
      window.chrome ??= {}
      window.chrome.cast = {
        AutoJoinPolicy: { ORIGIN_SCOPED: 'origin_scoped' },
        media: {
          DEFAULT_MEDIA_RECEIVER_APP_ID: 'CC1AD845',
          StreamType: { LIVE: 'LIVE' },
          HlsSegmentFormat: { TS: 'ts' },
          HlsVideoSegmentFormat: { MPEG2_TS: 'mpeg2_ts' },
          MediaInfo: class { constructor(contentId, contentType) { Object.assign(this, { contentId, contentType }) } },
          GenericMediaMetadata: class {},
          LoadRequest: class { constructor(media) { this.media = media } }
        }
      }
      window.__onGCastApiAvailable(true)
    `,
    }),
  )

  await page.goto(app.href)
  const press = (name: string) => page.getByRole('button', { name, exact: true }).click()
  await press('Cast to TV')
  await expect(page.locator('.room-code')).toBeVisible()
  const code = await page.locator('.room-code').textContent()
  const blocked = await request.post('/cast/' + code, { headers: { Origin: 'https://receiver.example' } })
  expect(blocked.status()).toBe(403)
  await expect(page.getByRole('button', { name: 'Choose Chromecast', exact: true })).toBeEnabled()
  const posted = page.waitForResponse(
    (res) => res.url() === app.origin + '/cast/' + code && res.request().method() === 'POST',
  )
  await press('Choose Chromecast')
  const response = await posted
  expect(response.status()).toBe(200)
  const { url } = await response.json()
  expect(url).toMatch(/^\/cast\/[a-f0-9]{48}\/live\.m3u8$/)
  await expect(page.getByRole('button', { name: 'TV connected' })).toBeVisible()
  expect(trace).toMatchObject({
    options: { receiverApplicationId: 'CC1AD845', autoJoinPolicy: 'origin_scoped' },
    userGesture: true,
    media: {
      contentId: app.origin + url,
      contentType: 'application/x-mpegURL',
      streamType: 'LIVE',
      metadata: { title: 'Doodle Dash' },
      hlsSegmentFormat: 'ts',
      hlsVideoSegmentFormat: 'mpeg2_ts',
    },
  })
  // A real Cast receiver has a different origin and no sender cookies.
  const playlist = await request.get(url, { headers: { Origin: 'https://receiver.example' } })
  expect(playlist.status()).toBe(200)
  expect(playlist.headers()['access-control-allow-origin']).toBe('*')
  expect(await playlist.text()).toMatch(/^#EXTM3U[\s\S]*s\d+\.ts/)
  await press('TV connected')
  await press('Stop casting')
  await expect.poll(() => trace.stopped).toBe(true)
  await expect(page.getByRole('button', { name: 'Choose Chromecast' })).toBeEnabled()
  await press('Watch on TV') // release the mirror room and its encoder
})
