import { Peer } from 'peerjs'
import { TURN_SECONDS, type Difficulty } from './game.ts'

// Only waiting hosts occupy slots. The player connection uses the room's
// independent peer, so the slot can be released as soon as a guest joins.
const slots = 8
const offline = 'Couldn’t reach the game service. Check your internet connection.'
const options = { secure: true, debug: 0 } as const
type Settings = { difficulty: Difficulty; rounds: number; turnSeconds?: number }

function lobbyId({ difficulty, rounds, turnSeconds = TURN_SECONDS }: Settings) {
  // Only matching settings share slots. Kids mode and nicknames never enter discovery.
  const site = location.origin + location.pathname.replace(/\/(index\.html)?$/, '')
  let hash = 2166136261
  for (const char of [site, difficulty, rounds, turnSeconds].join('|'))
    hash = Math.imul(hash ^ char.charCodeAt(0), 16777619)
  return 'doodle-dash-lobby-v2-' + (hash >>> 0).toString(36) + '-'
}

export function advertise(
  settings: Settings,
  code: string,
  ready: () => void,
  failed: (message: string) => void,
  race?: { vacant: ReadonlySet<string>; retry: () => void },
) {
  const prefix = lobbyId(settings)
  let peer: Peer | undefined
  let stopped = false
  const timer = window.setTimeout(() => fail(offline), 12_000)
  function stop() {
    stopped = true
    clearTimeout(timer)
    peer?.destroy()
  }
  function fail(message: string) {
    if (stopped) return
    stop()
    failed(message)
  }
  function claim(slot: number) {
    if (stopped) return
    if (slot === slots) return fail('These games are busy. Try another nickname or try again shortly.')
    try {
      const id = prefix + slot
      const candidate = new Peer(id, options)
      peer = candidate
      const active = () => !stopped && candidate === peer
      candidate.on('open', () => {
        if (!active()) return
        clearTimeout(timer)
        ready()
      })
      candidate.on('call', (call) => call.close())
      candidate.on('connection', (channel) => {
        if (!active()) return channel.close()
        const expiry = window.setTimeout(() => channel.close(), 8000)
        channel.on('close', () => clearTimeout(expiry))
        channel.on('error', () => channel.close())
        channel.on('open', () => {
          if (active()) channel.send(code)
        })
      })
      candidate.on('error', (error) => {
        if (!active()) return
        if (error.type === 'unavailable-id') {
          // Two phones found the same empty slot. The loser joins the winner.
          if (race?.vacant.has(id)) {
            stop()
            return race.retry()
          }
          peer = undefined
          candidate.destroy()
          claim(slot + 1)
        } else if (error.type !== 'webrtc' && error.type !== 'peer-unavailable') fail(offline)
      })
      candidate.on('disconnected', () => {
        if (active()) fail(offline)
      })
    } catch {
      fail(offline)
    }
  }
  queueMicrotask(() => claim(0))
  return stop
}

// Nicknames are exchanged only when joining the actual game. The waiting
// channel carries just a code, which never grants player or spectator access.
export function findPublic(
  settings: Settings,
  found: (code: string) => void,
  empty: (vacant: ReadonlySet<string>) => void,
  failed: (message: string) => void,
  excluded: readonly string[] = [],
) {
  const prefix = lobbyId(settings)
  let peer: Peer | undefined
  let stopped = false
  const timers: number[] = []
  const missed = new Set<string>()
  const vacant = new Set<string>()
  function stop() {
    stopped = true
    for (const timer of timers) clearTimeout(timer)
    peer?.destroy()
  }
  function fail(message: string) {
    if (stopped) return
    stop()
    failed(message)
  }
  function noMatch() {
    if (stopped) return
    stop()
    empty(vacant)
  }
  function skip(id: string) {
    missed.add(id)
    if (missed.size === slots) noMatch()
  }
  function probe(id: string) {
    if (!peer || stopped) return
    const channel = peer.connect(id, { reliable: true })
    channel.on('close', () => skip(id))
    channel.on('error', () => skip(id))
    channel.on('data', (code) => {
      if (stopped) return
      if (typeof code !== 'string' || !/^[A-Z2-9]{5}$/.test(code) || excluded.includes(code)) {
        channel.close()
        return skip(id)
      }
      stop()
      found(code)
    })
  }
  queueMicrotask(() => {
    if (stopped) return
    try {
      const timer = window.setTimeout(() => fail(offline), 9000)
      timers.push(timer)
      peer = new Peer(prefix + crypto.randomUUID(), options)
      peer.on('connection', (channel) => channel.close())
      peer.on('call', (call) => call.close())
      peer.on('disconnected', () => fail(offline))
      peer.on('error', (error) => {
        if (error.type === 'peer-unavailable') {
          // Multiple ICE candidates can each trigger an EXPIRE for one slot.
          const id = error.message.split(' ').at(-1)
          if (id?.startsWith(prefix)) {
            vacant.add(id)
            skip(id)
          }
        } else if (error.type !== 'webrtc') fail(offline)
      })
      peer.on('open', () => {
        clearTimeout(timer)
        // Usually slot zero answers before any other channel is needed.
        for (let i = 0; i < slots; i++) timers.push(window.setTimeout(() => probe(prefix + i), i * 125))
        timers.push(window.setTimeout(noMatch, 7000))
      })
    } catch {
      fail(offline)
    }
  })
  return stop
}
