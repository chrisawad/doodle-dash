import { strict as assert } from 'node:assert'
import { spawnSync } from 'node:child_process'
import { once } from 'node:events'
import type { AddressInfo } from 'node:net'
import test from 'node:test'
import { setTimeout as delay } from 'node:timers/promises'
import express from 'express'
import { registerCast } from '../server/cast.ts'
import { applyAction, createGame } from '../src/game.ts'
import type { Stroke } from '../src/protocol.ts'

const hasEncoder = spawnSync('ffmpeg', ['-encoders']).stdout?.includes('libx264')

test(
  'Cast serves a live, revocable HLS view of the current board',
  {
    skip: !hasEncoder && 'ffmpeg with libx264 is required for video output',
    timeout: 15_000,
  },
  async (t) => {
    const app = express()
    const game = createGame(['Ava', 'Leo'], 'medium', 3)
    applyAction(game, { type: 'ready' })
    applyAction(game, { type: 'pick', index: 0 })
    const room = { game, strokes: [] as Stroke[] }
    let active = true
    const cleanup = registerCast(app, (code) => (active && code === 'ABCDE' ? room : undefined))
    const server = app.listen(0, '127.0.0.1')
    t.after(() => {
      cleanup()
      server.close()
    })
    await once(server, 'listening')
    const root = 'http://127.0.0.1:' + (server.address() as AddressInfo).port
    const post = (code: string) => fetch(root + '/cast/' + code, { method: 'POST' })
    assert.equal((await post('WRONG')).status, 404)
    const { url } = await (await post('ABCDE')).json()
    assert.match(url, /^\/cast\/[a-f0-9]{48}\/live\.m3u8$/)
    assert.equal((await (await post('ABCDE')).json()).url, url)
    const playlist = root + url
    assert.equal((await fetch(new URL('unrelated.txt', playlist))).status, 404)
    assert.equal((await fetch(root + '/cast/ABCDE/live.m3u8')).status, 404)
    const response = await fetch(playlist)
    assert.equal(response.headers.get('access-control-allow-origin'), '*')
    assert.match(response.headers.get('content-type')!, /mpegurl/i)
    const manifest = await response.text()
    assert.match(manifest, /^#EXTM3U/)
    assert.doesNotMatch(manifest, /#EXT-X-ENDLIST/)

    // Decode a real MPEG-TS segment and sample the center of the drawing frame.
    async function pixel(file: string) {
      const segment = await fetch(new URL(file, playlist))
      assert.equal(segment.status, 200)
      assert.equal(segment.headers.get('content-type'), 'video/mp2t')
      const decoded = spawnSync(
        'ffmpeg',
        [
          '-loglevel',
          'error',
          '-i',
          'pipe:0',
          '-frames:v',
          '1',
          '-vf',
          'crop=2:2:468:360',
          '-pix_fmt',
          'rgb24',
          '-f',
          'rawvideo',
          'pipe:1',
        ],
        { input: Buffer.from(await segment.arrayBuffer()) },
      )
      assert.equal(decoded.status, 0, decoded.stderr.toString())
      return decoded.stdout.subarray(0, 3)
    }
    const first = manifest.match(/s\d+\.ts/g)!.at(-1)!
    assert.ok((await pixel(first)).every((channel) => channel > 240))
    room.strokes.push({ color: '#ff0000', width: 60, points: [450, 375, 550, 375] })
    // At least two further segments guarantee a frame following the stroke,
    // even if the first segment was almost complete when we added it.
    const sequence = (file: string) => Number(file.slice(1, -3))
    async function afterUpdate(before: string) {
      let next = before
      for (let i = 0; i < 25 && sequence(next) < sequence(before) + 2; i++) {
        await delay(200)
        next = (await (await fetch(playlist)).text()).match(/s\d+\.ts/g)!.at(-1)!
      }
      assert.ok(sequence(next) >= sequence(before) + 2)
      return next
    }
    const next = await afterUpdate(first)
    const [r, g, b] = await pixel(next)
    assert.ok(r > 230 && g < 30 && b < 30)
    // The replay starts with a centered blue tap. Keep later ink away from
    // that pixel so any frame, including a completed fast loop, is valid.
    room.strokes = [
      { color: '#0000ff', width: 60, points: [500, 375] },
      { color: '#ff0000', width: 60, points: [450, 500, 550, 500] },
    ]
    applyAction(game, { type: 'solved' })
    applyAction(game, { type: 'next' })
    game.drawingMs = 12_000
    game.replaySpeed = 16
    const [rr, gg, bb] = await pixel(await afterUpdate(next))
    assert.ok(bb > 230 && rr < 30 && gg < 30)
    active = false
    await delay(400)
    assert.equal((await fetch(playlist)).status, 404)
  },
)
