import type { Page } from '@playwright/test'

type Loop = { node: AudioBufferSourceNode; offset: number; ended: boolean }
type Probe = Window & { musicLoops: Loop[] }

// Observe the real device clock and playback nodes without substituting timers.
export async function observeMusic(page: Page) {
  await page.addInitScript(() => {
    const loops: Loop[] = []
    Object.assign(window, { musicLoops: loops })
    const start = AudioBufferSourceNode.prototype.start
    AudioBufferSourceNode.prototype.start = function (when, offset = 0, duration) {
      if (this.loop && !(this.context instanceof OfflineAudioContext)) {
        const entry = { node: this, offset, ended: false }
        loops.push(entry)
        this.addEventListener('ended', () => { entry.ended = true })
      }
      start.call(this, when, offset, duration)
    }
  })
}

export function musicState(page: Page) {
  return page.evaluate(() => (window as unknown as Probe).musicLoops.map(({ node, offset, ended }) => ({
    active: !ended && node.context.state === 'running',
    offset,
    duration: node.buffer!.duration,
  })))
}

// Render a half-second slice across the actual loop point. This checks the
// join at sample resolution without waiting a whole song in every test run.
export function renderJoin(page: Page) {
  return page.evaluate(async () => {
    const { buffer } = (window as unknown as Probe).musicLoops[0].node
    const rate = buffer!.sampleRate
    const offline = new OfflineAudioContext(1, rate / 2, rate)
    const loop = offline.createBufferSource()
    loop.buffer = buffer
    loop.loop = true
    loop.connect(offline.destination)
    loop.start(0, buffer!.duration - 0.25)
    const samples = (await offline.startRendering()).getChannelData(0)
    const join = samples.length / 2
    const energy = (part: Float32Array) => Math.sqrt(part.reduce((sum, n) => sum + n * n, 0) / part.length)
    return {
      before: energy(samples.subarray(0, join)),
      after: energy(samples.subarray(join)),
      jump: Math.abs(samples[join] - samples[join - 1]),
    }
  })
}
