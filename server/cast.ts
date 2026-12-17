import { spawn } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { existsSync, mkdtempSync, rm } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'
import { fileURLToPath } from 'node:url'
import { createCanvas, GlobalFonts, loadImage, type Image } from '@napi-rs/canvas'
import type { Express } from 'express'
import { QRCodeSVG } from 'qrcode.react'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { correctGuesser, publicGame, turnDuration, type Game } from '../src/game.ts'
import { paintStroke } from '../src/paint.ts'
import { createReplay, hasReplay, replaySpeed } from '../src/replay.ts'
import type { Stroke } from '../src/protocol.ts'

type Room = { game: Game | null; strokes: Stroke[]; invite?: string }
type Lookup = (code: string) => Room | undefined

const ink = '#202031'
const gold = '#ffda48'
const lavender = '#d0bbff'
const white = '#ffffff'
const font = import.meta.resolve('@fontsource/fredoka/files/fredoka-latin-700-normal.woff2')
GlobalFonts.registerFromPath(fileURLToPath(font), 'Fredoka')

// The default Cast receiver plays media. Render only the TV-safe snapshot into
// that media, sharing the phone's path renderer so strokes line up exactly.
function tvRenderer(origin: string) {
  const canvas = createCanvas(1280, 720)
  const ctx = canvas.getContext('2d')
  let code: string | undefined
  let qr: Image | undefined
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.lineJoin = 'round'

  function text(value: string, x: number, y: number, size: number, width: number, color = ink) {
    ctx.font = `bold ${size}px Fredoka, sans-serif`
    const length = ctx.measureText(value).width
    if (length > width) {
      const fit = Math.max(16, Math.floor((size * width) / length))
      ctx.font = `bold ${fit}px Fredoka, sans-serif`
    }
    ctx.fillStyle = color
    ctx.fillText(value, x, y, width)
  }

  function panel(x: number, y: number, w: number, h: number, color: string) {
    ctx.beginPath()
    ctx.roundRect(x + 3, y + 6, w, h, 24)
    ctx.fillStyle = ink
    ctx.fill()
    ctx.beginPath()
    ctx.roundRect(x, y, w, h, 24)
    ctx.fillStyle = color
    ctx.fill()
    ctx.strokeStyle = ink
    ctx.lineWidth = 5
    ctx.stroke()
  }

  function brand(x: number, y: number, size: number) {
    ctx.font = `bold ${size}px Fredoka, sans-serif`
    const left = ctx.measureText('Doodle').width
    const right = ctx.measureText('Dash').width
    ctx.strokeStyle = ink
    ctx.lineWidth = size / 6
    for (const [word, center, color] of [
      ['Doodle', x - right / 2 - size / 10, white],
      ['Dash', x + left / 2 + size / 10, gold],
    ] as const) {
      ctx.strokeText(word, center, y + size / 14)
      ctx.strokeText(word, center, y)
      text(word, center, y, size, 900, color)
    }
  }

  function draw(game: Game | null, strokes: Stroke[], seconds: number, speed?: Game['replaySpeed']) {
    ctx.fillStyle = '#fff9eb'
    ctx.fillRect(0, 0, 1280, 720)
    ctx.fillStyle = '#e7decc'
    for (let y = 12; y < 720; y += 30) {
      for (let x = 12; x < 1280; x += 30) ctx.fillRect(x, y, 3, 3)
    }
    if (!game) {
      if (qr && code) {
        brand(399, 285, 102)
        text('Waiting for the players…', 399, 424, 45, 670)
        panel(776, 116, 421, 485, white)
        ctx.drawImage(qr, 795, 134, 382, 382)
        text('Scan to join · ' + code, 986, 550, 32, 385)
      } else {
        brand(640, 300, 126)
        text('Waiting for the players…', 640, 436, 48, 1100)
      }
      return
    }
    const { names, scores, turn, phase, correct, fun } = game
    const artist = fun ? 0 : turn % names.length
    const order = names.map((_, i) => i).sort((a, b) => scores[b] - scores[a])
    const active = phase === 'drawing'
    const timed = active && game.deadline > 0
    const finished = phase === 'finished'
    const result = phase === 'result'

    const guesser = correctGuesser(game)
    const width = guesser < 0 ? 832 : 720
    if (guesser >= 0) {
      panel(108, 48, width, 68, gold)
      text(names[guesser] + ' guessed it!  +' + game.earned[guesser] + ' pts', 468, 82, 44, width - 42)
    }
    const x = 468 - width / 2
    const y = 672 - width * .75
    panel(x, y, width, width * .75, white)
    if (active || result || speed) {
      ctx.save()
      ctx.clip()
      ctx.translate(x, y)
      ctx.scale(width / 1000, width / 1000)
      for (const stroke of strokes) paintStroke(ctx, stroke)
      ctx.restore()
    } else if (fun) {
      text(phase === 'choose' ? 'Choosing a secret word…' : 'Pass to the next artist', 468, 360, 52, 740)
    } else {
      const winner = scores[order[0]] === scores[order[1]] ? 'It’s a tie!' : names[order[0]] + ' wins!'
      text(finished ? 'Final scores' : 'Up next', 468, 254, 40, 740)
      text(finished ? winner : names[artist], 468, 350, 90, 730)
      text(finished ? 'Thanks for playing!' : 'Choosing a secret word…', 468, 462, 48, 740)
    }

    ctx.save()
    // Center the header and turn card when there is no scoreboard underneath.
    if (fun) ctx.translate(0, 216)
    brand(1070, 63, 47)
    const label = fun
      ? 'Just for fun'
      : `Round ${Math.floor(turn / names.length) + 1} of ${game.rounds} · ${game.difficulty}`
    text(label, 1070, 117, 28, 302)
    panel(918, 149, 304, 96, timed && seconds <= 10 ? '#ff9388' : gold)
    if (result) {
      const outcome = guesser >= 0 || (fun && game.revealed) ? 'The word was' : correct ? 'Guessed it!' : 'Time’s up!'
      text(outcome, 1070, 175, 30, 266)
      text(game.word, 1070, 216, 37, 274)
    } else if (speed) {
      text(`${speed}× replay`, 1070, 175, 32, 266)
      text(fun ? 'Choosing a word…' : names[artist] + ' is choosing…', 1070, 216, 26, 274)
    } else if (timed) {
      text('Guess the word!', 1070, 170, 26, 272)
      text(`${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`, 1070, 212, 54, 264)
    } else {
      text(active ? 'Guess the word!' : finished ? 'Game over' : 'Get ready!', 1070, 197, 43, 272)
    }
    ctx.restore()
    if (fun) return

    const height = qr ? 207 : 402
    const compact = names.length > 3
    const row = compact ? (height - 10) / names.length : (height + 14) / names.length
    if (compact) panel(918, 265, 304, height, white)
    order.forEach((i, rank) => {
      const y = 265 + rank * row
      const role = i === artist ? 'Draw' : 'Guess'
      const prefix = finished ? '' : (result ? '+' + game.earned[i] : role) + ' · '
      if (compact) {
        const center = y + 5 + row / 2
        const size = Math.min(28, row * 0.83)
        if (!finished && i === artist) {
          ctx.fillStyle = lavender
          ctx.fillRect(925, y + 6, 290, row - 2)
        }
        text(names[i], 1000, center, size, 139)
        text(prefix + scores[i], 1144, center, size, 134)
      } else {
        const h = row - 14
        panel(918, y, 304, h, !finished && i === artist ? lavender : '#96edcf')
        text(names[i], 1070, y + h * 0.3, Math.min(42, h * 0.46), 270)
        text(prefix + scores[i] + ' pts', 1070, y + h * 0.73, Math.min(32, h * 0.38), 270)
      }
    })
    if (qr && code) {
      panel(918, 492, 304, 180, white)
      ctx.drawImage(qr, 927, 498, 168, 168)
      text('Scan to', 1152, 545, 26, 109)
      text('join', 1152, 574, 26, 109)
      text(code, 1152, 619, 29, 109)
    }
  }

  // Rooms append to the last stroke. Reuse the encoded PNG until a visible
  // field, the clock or the drawing changes, even while the HLS stream runs.
  let previous = ''
  let lastStroke: Stroke | undefined
  let frame: Buffer | undefined
  let replay: {
    turn: number
    speed: ReturnType<typeof replaySpeed>
    start: number
    timeline: ReturnType<typeof createReplay>
  } | undefined
  return async ({ game, strokes, invite }: Room) => {
    const next = !game?.fun && invite && /^[A-Z2-9]{5}$/.test(invite) ? invite : undefined
    if (code !== next) {
      // Cache the locally generated QR across strokes and timer ticks.
      code = next
      qr = undefined
      if (code) {
        const value = new URL('/?join=' + code + '&invite=1', origin).href
        const svg = createElement(QRCodeSVG, { value, size: 512, marginSize: 4, level: 'M' })
        qr = await loadImage(Buffer.from(renderToStaticMarkup(svg)))
      }
    }
    const state = game && publicGame(game, 'tv')
    if (state && hasReplay(state, strokes)) {
      const speed = replaySpeed(state.replaySpeed)
      if (replay?.turn !== state.turn || replay.speed !== speed) {
        replay = {
          turn: state.turn,
          speed,
          start: performance.now(),
          timeline: createReplay(strokes, state.drawingMs, speed),
        }
      }
      strokes = replay.timeline.frame(performance.now() - replay.start)
    } else {
      replay = undefined
    }
    const seconds =
      state?.phase === 'drawing' && state.deadline > 0
        ? Math.max(0, Math.min(turnDuration(state), Math.ceil((state.deadline - Date.now()) / 1000)))
        : 0
    const last = strokes.at(-1)
    const key = JSON.stringify([state, code, seconds, strokes.length, last?.points.length])
    if (frame && key === previous && last === lastStroke) return frame
    draw(state, strokes, seconds, replay?.speed)
    previous = key
    lastStroke = last
    frame = await canvas.encode('png')
    return frame
  }
}

const fps = 6
const keyInterval = 4
const maxStreams = 4
const idleMs = 30_000

function startStream(room: Room, origin: string, alive: () => boolean, remove: () => void) {
  const render = tvRenderer(origin)
  const token = randomBytes(24).toString('hex')
  const dir = mkdtempSync(join(tmpdir(), 'doodle-dash-'))
  // Each independently decodable TS segment is 2/3 of a second. File renames
  // publish a complete segment before it appears in the live playlist.
  const ffmpeg = spawn(
    'ffmpeg',
    [
      '-loglevel',
      'error',
      '-f',
      'image2pipe',
      '-framerate',
      String(fps),
      '-analyzeduration',
      '0',
      '-probesize',
      '32',
      '-threads',
      '1',
      '-c:v',
      'png',
      '-i',
      'pipe:0',
      '-an',
      '-c:v',
      'libx264',
      '-pix_fmt',
      'yuv420p',
      '-profile:v',
      'baseline',
      '-level',
      '3.1',
      '-threads',
      '2',
      '-preset',
      'veryfast',
      '-tune',
      'zerolatency',
      '-crf',
      '19',
      '-g',
      String(keyInterval),
      '-sc_threshold',
      '0',
      '-f',
      'hls',
      '-hls_time',
      '0.66',
      '-hls_list_size',
      '6',
      '-hls_delete_threshold',
      '3',
      '-hls_flags',
      'independent_segments+delete_segments+omit_endlist+temp_file',
      '-hls_segment_filename',
      's%d.ts',
      'live.m3u8',
    ],
    { cwd: dir, stdio: ['pipe', 'ignore', 'ignore'] },
  )

  let stopped = false
  let lastRequest = Date.now()
  let busy = false
  let initial = true
  function stop() {
    if (stopped) return
    stopped = true
    clearInterval(timer)
    remove()
    // Closing the pipe unblocks ffmpeg even when it is waiting on an empty
    // input buffer. There is no final file to flush for this live feed.
    ffmpeg.stdin.destroy()
    ffmpeg.kill()
  }
  async function writeFrame() {
    if (!alive() || Date.now() - lastRequest > idleMs) return stop()
    if (busy || ffmpeg.stdin.writableNeedDrain) return
    busy = true
    try {
      const png = await render(room)
      if (stopped) return
      // Seed a playable window immediately. Later frames arrive in real time.
      ffmpeg.stdin.write(initial ? Buffer.concat(Array(keyInterval * 5 + 1).fill(png)) : png)
      initial = false
    } catch {
      stop()
    } finally {
      busy = false
    }
  }
  const timer = setInterval(writeFrame, 1000 / fps)
  ffmpeg.on('error', stop)
  ffmpeg.stdin.on('error', stop)
  ffmpeg.on('close', () => {
    stop()
    rm(dir, { recursive: true, force: true, maxRetries: 2 }, () => {})
  })
  void writeFrame()
  async function ready() {
    for (let i = 0; i < 100 && !stopped; i++) {
      if (existsSync(join(dir, 's4.ts'))) return true
      await delay(50)
    }
    stop()
    return false
  }
  return {
    room,
    token,
    dir,
    stop,
    ready: ready(),
    touch() {
      lastRequest = Date.now()
    },
  }
}

export function registerCast(app: Express, getRoom: Lookup) {
  const streams = new Map<string, ReturnType<typeof startStream>>()
  app.post('/cast/:code', async (req, res) => {
    res.set('Cache-Control', 'no-store')
    const code = req.params.code.toUpperCase()
    const room = getRoom(code)
    if (!room) return res.status(404).json({ error: 'Game room not found.' })
    let stream = streams.get(code)
    if (stream && stream.room !== room) {
      stream.stop()
      stream = undefined
    }
    try {
      if (!stream) {
        if (streams.size >= maxStreams)
          return res.status(503).json({ error: 'All TV streams are busy. Try again soon.' })
        stream = startStream(
          room,
          new URL(req.get('origin') || req.protocol + '://' + req.get('host')).origin,
          () => getRoom(code) === room,
          () => streams.delete(code),
        )
        streams.set(code, stream)
      }
      stream.touch()
      if ((await stream.ready) && streams.get(code) === stream) {
        return res.json({ url: `/cast/${stream.token}/live.m3u8` })
      }
    } catch {
      stream?.stop()
    }
    return res.status(503).json({ error: 'TV video is unavailable. Use the browser TV view instead.' })
  })

  // A Cast receiver fetches media without the sender's session or cookies.
  // Only these temporary, unguessable media URLs are available cross-origin.
  app.all('/cast/:token/:file', (req, res) => {
    res.set({
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, HEAD, OPTIONS',
      'Access-Control-Allow-Headers': 'Range, Content-Type, If-Modified-Since, If-None-Match',
      'Access-Control-Expose-Headers': 'Content-Length, Content-Range, Accept-Ranges',
      'Cache-Control': 'no-store',
    })
    if (req.method === 'OPTIONS') return res.sendStatus(204)
    if (!['GET', 'HEAD'].includes(req.method)) return res.sendStatus(405)
    const { token, file } = req.params
    const stream = [...streams.values()].find((s) => s.token === token)
    if (!stream || !/^(live\.m3u8|s\d+\.ts)$/.test(file)) return res.sendStatus(404)
    stream.touch()
    res.type(file === 'live.m3u8' ? 'application/vnd.apple.mpegurl' : 'video/mp2t')
    res.sendFile(file, { root: stream.dir }, (err) => {
      if (err && !res.headersSent) res.sendStatus(404)
    })
  })

  return () => {
    for (const stream of streams.values()) stream.stop()
  }
}
