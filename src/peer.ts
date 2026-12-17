import { Peer, type DataConnection } from 'peerjs'
import {
  connectGuest, onDirectRouteStalled, peerOptions, receiveOffer, relayEnabled,
  relayHost, relayMessage, requestMatchRelay, type Approved,
} from './relay.ts'
import { advertise, findPublic } from './lobby.ts'
import { checkpoint, read, remember } from './recovery.ts'
import {
  applyAction,
  createGame,
  createRematch,
  dropPlayer,
  isFunDisplay,
  MAX_PLAYERS,
  TURN_SECONDS,
  publicGame,
  queuePlayer,
  validateName,
  validateNames,
  validateOptions,
  type Game,
} from './game.ts'
import type { Ink, Join, Request, Response, Stroke } from './protocol.ts'

type Host = {
  code: string
  token: string
  guests: string[]
  invite?: string
  setup: Extract<Join, { type: 'create' | 'mirror' }>
  game: Game | null
  strokes: Stroke[]
}
type Receiver = (response: Response, pendingInk?: Ink[]) => void
type Visitor = number | 'tv'
const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
const prefix = 'doodle-dash-v1-'
const hostKey = (code: string) => prefix + code

function random(length: number) {
  return Array.from(crypto.getRandomValues(new Uint8Array(length)), (byte) => alphabet[byte % 32]).join('')
}

// Only the hosting tab retains the private deck. Never send its resume token over WebRTC.
function hostFor(request: Join): Host | null {
  if (request.type === 'create' || request.type === 'mirror') {
    if (request.type === 'create') {
      const error =
        validateName(request.name) || validateOptions(request.difficulty, request.rounds, request.turnSeconds)
      if (error) throw new RangeError(error)
    }
    return {
      code: random(5),
      token: 'host-' + random(32),
      guests: [],
      setup: request,
      game: null,
      strokes: [],
    }
  }
  if (request.type !== 'resume' || !request.token.startsWith('host-')) return null
  const saved = read<Host>(hostKey(request.code))
  if (saved?.token === request.token && saved.code === request.code) {
    // Preserve rooms opened before additional player seats were supported.
    const legacy = (saved as Host & { guest?: string }).guest
    saved.guests ??= legacy ? [legacy] : []
    return saved
  }
  throw new RangeError('This room has closed. Create a new room to play again.')
}

function points(data: number[]) {
  return (
    Array.isArray(data) &&
    data.length > 0 &&
    data.length % 2 === 0 &&
    data.every((v, i) => Number.isFinite(v) && v >= 0 && v <= (i % 2 ? 750 : 1000))
  )
}

function stroke(line: Stroke) {
  return (
    line &&
    typeof line.color === 'string' &&
    /^#[a-f\d]{6}$/i.test(line.color) &&
    Number.isFinite(line.width) &&
    line.width >= 1 &&
    line.width <= 100 &&
    points(line.points)
  )
}

function validInk(ink: Ink) {
  return ink?.type === 'stroke'
    ? stroke(ink.stroke)
    : ink?.type === 'extend'
      ? points(ink.points)
      : ink?.type === 'clear' || ink?.type === 'undo'
}

function scores(data: number[], count: number) {
  return Array.isArray(data) && data.length === count && data.every((v) => Number.isSafeInteger(v) && v >= 0)
}

function validResponse(data: Response, watching = false) {
  if (data?.type === 'state' || data?.type === 'presence') {
    if (data.castAudio !== undefined && typeof data.castAudio !== 'boolean') return false
  }
  switch (data?.type) {
    case 'state': {
      const { game, now, strokes } = data
      if (
        data.seat !== undefined &&
        (!Number.isInteger(data.seat) || data.seat < 0 || data.seat >= MAX_PLAYERS)
      )
        return false
      if (data.invite !== undefined && !/^[A-Z2-9]{5}$/.test(data.invite)) return false
      if (!Number.isFinite(now) || !Array.isArray(strokes) || strokes.length > 3000 || !strokes.every(stroke))
        return false
      if (game?.drawingMs !== undefined && (!Number.isFinite(game.drawingMs) || game.drawingMs < 0)) return false
      if (game?.fun !== undefined) {
        return (
          watching &&
          data.seat === undefined &&
          data.invite === undefined &&
          isFunDisplay(game) &&
          game.deck === undefined &&
          Array.isArray(game.choices) &&
          game.choices.length === 0 &&
          (game.phase === 'result' || game.word === '')
        )
      }
      return (
        game === null ||
        (game &&
          !validateNames(game.names) &&
          (!game.queue || (Array.isArray(game.queue) && !validateNames([...game.names, ...game.queue]))) &&
          !validateOptions(game.difficulty, game.rounds, game.turnSeconds) &&
          scores(game.scores, game.names.length) &&
          scores(game.earned, game.names.length) &&
          Number.isInteger(game.turn) &&
          game.turn >= 0 &&
          game.turn < game.rounds * game.names.length &&
          Number.isFinite(game.deadline) &&
          ['handoff', 'choose', 'drawing', 'result', 'finished'].includes(game.phase) &&
          typeof game.correct === 'boolean' &&
          typeof game.word === 'string' &&
          game.word.length <= 100 &&
          Array.isArray(game.choices) &&
          game.choices.length <= 3 &&
          game.choices.every((word) => typeof word === 'string' && word.length <= 100))
      )
    }
    case 'ink':
      return validInk(data.ink)
    case 'miss':
      return typeof data.text === 'string' && data.text.length <= 100
    case 'presence':
      return (
        Array.isArray(data.players) &&
        data.players.length >= 2 &&
        data.players.length <= MAX_PLAYERS &&
        data.players.every((v) => typeof v === 'boolean') &&
        Number.isInteger(data.viewers)
      )
    case 'error':
      return typeof data.message === 'string' && data.message.length <= 200 && typeof data.fatal === 'boolean'
    default:
      return false
  }
}

type Transfer = { type: 'transfer'; host: Host }
function sendTo(connection: DataConnection, message: Request | Response | Transfer) {
  // PeerJS's binary serializer chunks larger board snapshots. Use a JSON string
  // inside it so the receiving end can cap the size before decoding any objects.
  if (connection.open) connection.send(JSON.stringify(message))
}

function startRoom(host: Host, receive: Receiver, matched: () => void) {
  const clients = new Map<DataConnection, Visitor>()
  const mirror = host.setup.type === 'mirror'
  const isPublic = host.setup.type === 'create' && !!host.setup.public
  // Only live connections count. A replacement seat or a restored host must
  // report its own Cast session before it can silence anyone else's phone.
  let hostCasting = false
  const casters = new WeakSet<DataConnection>()
  const castAudio = () => hostCasting || [...clients.keys()].some((client) => casters.has(client))
  let clock: number | undefined
  let saveTimer: number | undefined
  let transferred: Promise<void> | undefined
  let closed = false
  let coordinates = host.strokes.reduce((count, line) => count + line.points.length, 0)

  function save() {
    clearTimeout(saveTimer)
    saveTimer = undefined
    if (closed) return
    remember(hostKey(host.code), host)
    if (!mirror) checkpoint({ seat: { type: 'resume', code: host.code, token: host.token }, host })
  }
  function presence(only?: DataConnection) {
    const players = Array<boolean>(Math.max(2, host.guests.length + 1)).fill(false)
    players[0] = true
    let viewers = 0
    for (const role of clients.values()) {
      if (role === 'tv') viewers++
      else players[role] = true
    }
    const data: Response = { type: 'presence', players, viewers, castAudio: castAudio() }
    if (only) return sendTo(only, data)
    receive(data)
    for (const client of clients.keys()) sendTo(client, data)
  }
  function state(viewer: Visitor | 0, probe?: number): Response {
    return {
      type: 'state',
      probe,
      castAudio: castAudio(),
      game: host.game && publicGame(host.game, viewer),
      seat: viewer === 'tv' ? undefined : viewer,
      invite: mirror ? host.invite : undefined,
      strokes: viewer === 0 ? structuredClone(host.strokes) : host.strokes,
      now: Date.now(),
    }
  }
  function sync() {
    clearTimeout(clock)
    if (!mirror && host.game?.phase === 'drawing') {
      clock = window.setTimeout(expire, Math.max(1, host.game.deadline - Date.now()))
    }
    save()
    if (!mirror) receive(state(0))
    for (const [client, role] of clients) sendTo(client, state(role))
  }
  function expire() {
    if (!closed && !mirror && host.game?.phase === 'drawing') {
      applyAction(host.game, { type: 'timeout' })
      sync()
    }
  }
  function visibility() {
    if (document.hidden) save()
    else expire()
  }
  function close(end: boolean) {
    if (closed) return
    if (!end) save()
    closed = true
    clearTimeout(clock)
    clearTimeout(saveTimer)
    window.removeEventListener('pagehide', save)
    window.removeEventListener('pageshow', expire)
    document.removeEventListener('visibilitychange', visibility)
    if (end) {
      remember(hostKey(host.code), null)
      for (const client of clients.keys()) {
        sendTo(client, { type: 'error', message: 'The host closed this room.', fatal: true })
      }
    }
    clients.clear()
  }

  function restart(next: Game) {
    host.game = next
    host.strokes.length = coordinates = 0
  }
  function depart(game: Game, index: number) {
    if (index < game.names.length && game.names.length === 2) {
      const remaining = [game.names[1 - index], ...(game.queue ?? [])]
      restart(createGame(remaining, game.difficulty, game.rounds, game.turnSeconds))
    } else {
      if (index === game.turn % game.names.length) host.strokes.length = coordinates = 0
      dropPlayer(game, index)
    }
    if (index === 0) {
      // The first connected remaining player takes over the room's original
      // address. Other devices keep their tokens and automatically reconnect.
      const successor =
        [...clients].find(([client, role]) => client.open && role === 1) ??
        [...clients].find(
          ([client, role]) => client.open && typeof role === 'number' && role <= host.game!.names.length,
        )
      if (!successor) return close(true)
      const next = (successor[1] as number) - 1
      if (next) {
        const updated = host.game!
        for (const values of [updated.names, updated.scores, updated.earned, host.guests]) {
          const old = values[0]
          values[0] = values[next]
          values[next] = old
        }
        const artist = updated.turn % updated.names.length
        if (artist === 0) updated.turn += next
        else if (artist === next) updated.turn -= next
      }
      host.guests.shift()
      transferred = new Promise<void>((done) => {
        const timer = window.setTimeout(done, 5000)
        successor[0].on('data', (message) => {
          if (message !== 'saved') return
          clearTimeout(timer)
          done()
        })
      })
      sendTo(successor[0], { type: 'transfer', host: { ...host, token: 'host-' + random(32) } })
      close(false)
      remember(hostKey(host.code), null)
      return
    }
    host.guests.splice(index - 1, 1)
    for (const [client, role] of clients) {
      if (role === index) clients.delete(client)
      else if (typeof role === 'number' && role > index) clients.set(client, role - 1)
    }
    sync()
    presence()
  }
  function play(message: Request, from?: DataConnection) {
    if (closed) return
    const index = from ? clients.get(from) : 0
    if (typeof index !== 'number') return
    if (message.type === 'castAudio') {
      if (isPublic || typeof message.active !== 'boolean') return
      if (message.active === (from ? casters.has(from) : hostCasting)) return
      if (!from) hostCasting = message.active
      else if (message.active) casters.add(from)
      else casters.delete(from)
      return presence()
    }
    if (message.type === 'leave') {
      if (host.game && !mirror && host.guests.length >= 2) return depart(host.game, index)
      close(true)
      if (from) receive({ type: 'error', message: 'The other player left the game.', fatal: true })
      return
    }
    if (mirror && !from && message.type === 'publish') {
      if (message.game?.fun !== undefined && (message.invite !== undefined || !isFunDisplay(message.game)))
        return
      host.game = message.game && publicGame(message.game, 'tv')
      host.invite = message.invite
      host.strokes = structuredClone(message.strokes)
      coordinates = host.strokes.reduce((n, line) => n + line.points.length, 0)
      return sync()
    }
    const game = host.game
    if (!game || (index >= game.names.length && !(mirror && game.fun))) return
    const artist = mirror || game.turn % game.names.length === index
    if (!mirror && game.phase === 'drawing' && Date.now() >= game.deadline) return expire()
    if (message.type === 'ink' && artist && game.phase === 'drawing') {
      const { ink } = message
      if (!validInk(ink)) return
      const lines = host.strokes
      if (ink.type === 'clear') {
        lines.length = coordinates = 0
      } else if (ink.type === 'undo') {
        coordinates -= lines.pop()?.points.length ?? 0
      } else {
        const pts = ink.type === 'stroke' ? ink.stroke.points : ink.points
        if (coordinates + pts.length > 120_000) return
        if (ink.type === 'stroke') {
          if (lines.length >= 3000) return
          lines.push({ color: ink.stroke.color, width: ink.stroke.width, points: [...pts] })
        } else {
          const line = lines.at(-1)
          if (!line) return
          for (const pt of pts) line.points.push(pt)
        }
        coordinates += pts.length
      }
      saveTimer ??= window.setTimeout(save, 500)
      if (from) receive({ type: 'ink', ink })
      for (const client of clients.keys()) if (client !== from) sendTo(client, message)
      return
    }
    if (mirror) return
    if (message.type === 'replay' && !from) {
      const next = createRematch(game, message.settings)
      if (!next) return
      restart(next)
    } else if (message.type === 'action' && message.action) {
      const { action } = message
      if (action.type === 'guess') {
        if (artist || typeof action.text !== 'string' || !action.text.trim() || action.text.length > 100)
          return
      } else if (!artist && action.type !== 'next' && action.type !== 'timeout') return
      if (!applyAction(game, action, Date.now(), index)) {
        if (action.type === 'guess' && game.phase === 'drawing') {
          const miss: Response = { type: 'miss', text: action.text.trim() }
          receive(miss)
          for (const [client, role] of clients)
            if (typeof role === 'number' && role < game.names.length) sendTo(client, miss)
        }
        return
      }
      // Keep the finished board for spectators until the artist picks a word.
      if (action.type === 'pick' && game.phase === 'drawing') host.strokes.length = coordinates = 0
    } else return
    sync()
  }

  function accept(client: DataConnection, approved?: Approved) {
    const drop = () => {
      if (clients.delete(client) && !closed) presence()
      client.close()
    }
    const timer = window.setTimeout(drop, 15_000)
    client.on('error', drop)
    client.on('close', () => {
      clearTimeout(timer)
      if (clients.delete(client) && !closed) presence()
    })
    client.on('data', (raw) => {
      if (closed || typeof raw !== 'string' || raw.length > 65536) return drop()
      try {
        const data = JSON.parse(raw) as Request
        if (clients.has(client)) {
          if (data.type === 'sync' && Number.isSafeInteger(data.probe)) {
            // Only this authenticated channel gets its own view, never the
            // drawer's choices or a role selected by the requesting phone.
            sendTo(client, state(clients.get(client)!, data.probe))
            return presence(client)
          }
          if (data.type === 'leave' && clients.get(client) === 'tv') return drop()
          return play(data, client)
        }
        if (!('code' in data) || data.code !== host.code) return drop()
        if (approved && (approved.purpose !== data.type ||
            (data.type === 'resume' && approved.token !== data.token))) return drop()
        let role: Visitor
        if (data.type === 'watch' && !isPublic) {
          if (clients.size >= 8) throw new RangeError('Too many screens are watching.')
          role = 'tv'
        } else if (
          (data.type === 'join' || data.type === 'joinPublic') &&
          (data.type === 'joinPublic' ? isPublic : !isPublic || data.invited === true) &&
          host.setup.type === 'create'
        ) {
          const { name, difficulty, rounds, turnSeconds } = host.setup
          if (data.type === 'joinPublic' && (
            data.difficulty !== difficulty ||
            data.rounds !== rounds ||
            data.turnSeconds !== (turnSeconds ?? TURN_SECONDS)
          )) throw new RangeError('Game settings do not match.')
          if (host.game) {
            if (data.type === 'joinPublic') throw new RangeError('This game has already started.')
            queuePlayer(host.game, data.name)
          } else host.game = createGame([name, data.name], difficulty, rounds, turnSeconds)
          role = host.guests.push('guest-' + random(32))
          matched()
        } else if (data.type === 'resume' && host.guests.includes(data.token)) {
          role = host.guests.indexOf(data.token) + 1
          for (const [prior, seat] of clients) {
            if (seat === role) {
              clients.delete(prior)
              sendTo(prior, { type: 'error', message: 'Your seat was reopened.', fatal: true })
              window.setTimeout(() => prior.close(), 100)
            }
          }
        } else throw new RangeError('Your seat is unavailable.')
        clearTimeout(timer)
        clients.set(client, role)
        sendTo(client, {
          type: 'welcome',
          code: host.code,
          role,
          token: role === 'tv' ? '' : host.guests[role - 1],
          public: isPublic || undefined,
        })
        if (data.type === 'join' || data.type === 'joinPublic') sync()
        else sendTo(client, state(role))
        presence()
      } catch (error) {
        sendTo(client, {
          type: 'error',
          message: error instanceof RangeError ? error.message : 'Invalid room message.',
          fatal: true,
        })
        window.setTimeout(drop, 100)
      }
    })
  }

  window.addEventListener('pagehide', save)
  window.addEventListener('pageshow', expire)
  document.addEventListener('visibilitychange', visibility)
  if (host.game?.phase === 'drawing' && !mirror) applyAction(host.game, { type: 'timeout' })
  function start() {
    receive({
      type: 'welcome',
      role: mirror ? 'mirror' : 0,
      code: host.code,
      token: host.token,
      public: isPublic || undefined,
    })
    sync()
    presence()
  }
  return {
    start,
    accept,
    play,
    save,
    close,
    get transferred() {
      return transferred
    },
  }
}

/** PeerServer only introduces browsers. All names, prompts and strokes travel
 * over their ordered WebRTC data channel, after it opens. */
export function openPeer(request: Join, receive: Receiver, lost: (pause?: string) => void, onRelay?: () => void) {
  let peer: Peer | undefined
  let room: ReturnType<typeof startRoom> | undefined
  let link: DataConnection | undefined
  let closed = false
  let ready = false
  let receivedState = false
  let probe = 0
  let probeTimer: number | undefined
  let pendingInk: Ink[] = []
  let signalRetry: number | undefined
  let signalDeadline: number | undefined
  let attempts = 0
  let retry: number | undefined
  let cancelLobby: (() => void) | undefined
  const tried: string[] = []
  const contested = new Set<string>()
  let openingPublic = false
  let life: AbortController | undefined
  let usingRelay = false
  let tryRelay: (() => boolean) | undefined
  let timeout: number
  function deadline(ms: number) {
    clearTimeout(timeout)
    timeout = window.setTimeout(() => {
      // A late signaling answer may leave less than the normal six-second
      // grace period before a saved seat would otherwise start over.
      if (tryRelay?.()) return
      if (usingRelay && !ready) relayFailed()
      else if (ready || request.type === 'resume') disconnected()
      else fail('Couldn’t connect. Check your network and try again.')
    }, ms)
  }
  deadline(request.type === 'resume' ? 9000 : 20_000)

  function relayFailed(error?: unknown) {
    if (closed) return
    const message = relayMessage(error)
    close(true) // Give cancellation metadata time to reach the other screen.
    if (request.type === 'resume' || request.type === 'watch') lost(message)
    else receive({ type: 'error', message, fatal: true })
  }

  function close(flush = false) {
    if (closed) return
    closed = true
    life?.abort()
    clearTimeout(timeout)
    clearTimeout(retry)
    clearTimeout(probeTimer)
    clearTimeout(signalRetry)
    clearTimeout(signalDeadline)
    cancelLobby?.()
    room?.close(false)
    const current = peer
    if (room?.transferred) void room.transferred.then(() => current?.destroy())
    else if (flush) window.setTimeout(() => current?.destroy(), 150)
    else current?.destroy()
  }
  function fail(message: string) {
    if (closed) return
    close()
    receive({ type: 'error', message, fatal: true })
  }
  function disconnected() {
    if (closed) return
    close()
    lost()
  }

  // Chrome may keep a data channel marked open across phone sleep. Ask
  // for a fresh snapshot over it before discarding a usable connection.
  function refresh() {
    if (closed || !ready) return false
    if (room) return true
    if (!link?.open || !receivedState) return false
    if (probeTimer !== undefined) return true
    probeTimer = window.setTimeout(disconnected, 2500)
    sendTo(link, { type: 'sync', probe: ++probe })
    return true
  }

  function search() {
    if (closed || request.type !== 'joinPublic') return
    const problem = validateName(request.name) || validateOptions(request.difficulty, request.rounds, request.turnSeconds)
    if (problem) return fail(problem)
    openingPublic = false
    life?.abort()
    if (usingRelay) deadline(20_000)
    usingRelay = false
    tryRelay = undefined
    const old = peer
    peer = undefined
    link = undefined
    old?.destroy()
    cancelLobby = findPublic(
      request,
      (code) => {
        tried.push(code)
        dial()
      },
      () => {
        openingPublic = true
        dial()
      },
      fail,
      tried,
    )
  }

  function dial() {
    if (closed) return
    try {
      const host = hostFor(request.type === 'joinPublic' && openingPublic
        ? { ...request, type: 'create', public: true }
        : request)
      const code =
        host?.code ??
        (request.type === 'joinPublic'
          ? tried.at(-1)!
          : 'code' in request
            ? request.code.trim().toUpperCase()
            : '')
      if (!/^[A-Z2-9]{5}$/.test(code)) return fail('Enter a five-character room code.')
      if (!('RTCPeerConnection' in window)) return fail('This browser can’t connect to another screen.')
      life?.abort()
      life = new AbortController()
      const { signal } = life
      const client = new Peer(host ? hostKey(code) : prefix + random(24), peerOptions)
      peer = client
      function current() {
        return !closed && peer === client
      }
      const admit = host && relayHost(client, {
        guests: host.guests,
        permits(purpose) {
          if (purpose === 'watch') return host.setup.type === 'mirror' || !host.setup.public
          if (host.setup.type !== 'create') return false
          if (purpose === 'resume') return host.guests.length > 0
          if (purpose === 'joinPublic') return !!host.setup.public && !host.game
          return purpose === 'join' && host.guests.length < MAX_PLAYERS - 1
        },
      }, signal)
      client.on('connection', (incoming) => {
        if (!current()) return incoming.close()
        if (!admit) return receiveOffer(incoming)
        if (!room) return incoming.close()
        admit(incoming, (approved) => room?.accept(incoming, approved))
      })
      client.on('call', (call) => call.close())
      client.on('open', () => {
        if (!current()) return
        clearTimeout(signalDeadline)
        if (ready) return
        if (host) {
          const start = () => {
            if (!current()) return
            clearTimeout(timeout)
            ready = true
            room = startRoom(host, receive, () => cancelLobby?.())
            room.start()
          }
          if (host.setup.type === 'create' && host.setup.public && !host.game) {
            cancelLobby = advertise(host.setup, code, start, (message) => {
              if (ready || request.type === 'resume') disconnected()
              else fail(message)
            }, openingPublic ? { contested, retry: search } : undefined)
          } else start()
          return
        }
        connect()
      })
      // The signaling service has to return an answer before we can
      // distinguish a blocked direct route from a missing room.
      function connect(approval?: Awaited<ReturnType<typeof requestMatchRelay>>) {
        const channel = connectGuest(client, hostKey(code), request, approval)
        link = channel
        const pc = channel.peerConnection
        let opened = false
        function fallback() {
          if (!current() || link !== channel || opened || !relayEnabled || usingRelay || !pc?.remoteDescription)
            return false
          usingRelay = true
          tryRelay = undefined
          link = undefined
          channel.close()
          onRelay?.()
          deadline(125_000)
          void requestMatchRelay(client, hostKey(code), request, signal).then((grant) => {
            if (!current()) return
            deadline(20_000)
            connect(grant)
          }).catch((error) => {
            if (current()) relayFailed(error)
          })
          return true
        }
        if (relayEnabled && !approval && pc) {
          tryRelay = fallback
          onDirectRouteStalled(pc, signal, fallback)
        }
        channel.on('iceStateChanged', (state) => {
          if (current() && link === channel && ready && state === 'disconnected' && !document.hidden) refresh()
        })
        channel.on('open', () => {
          if (link !== channel) return
          tryRelay = undefined
          opened = true
          if (current() && ('code' in request || request.type === 'joinPublic'))
            sendTo(channel, { ...request, code })
        })
        channel.on('data', (raw) => {
          if (!current() || link !== channel) return
          try {
            if (typeof raw !== 'string' || raw.length > 2_000_000) return fail('Invalid room data.')
            const data = JSON.parse(raw) as Response | Transfer
            if (data.type === 'transfer') {
              const takeover = data.host
              if (
                !ready ||
                request.type === 'watch' ||
                takeover?.code !== code ||
                takeover.setup?.type !== 'create' ||
                !/^host-[A-Z2-9]{32}$/.test(takeover.token) ||
                !takeover.game ||
                !Array.isArray(takeover.game.deck) ||
                !Array.isArray(takeover.guests) ||
                takeover.guests.length !==
                  takeover.game.names.length + (takeover.game.queue?.length ?? 0) - 1 ||
                !takeover.guests.every((t) => /^guest-[A-Z2-9]{32}$/.test(t)) ||
                !validResponse({
                  type: 'state',
                  game: takeover.game,
                  strokes: takeover.strokes,
                  now: Date.now(),
                })
              )
                return fail('Invalid room handoff.')
              remember(hostKey(code), takeover)
              checkpoint({ seat: { type: 'resume', code, token: takeover.token }, host: takeover })
              receive({
                type: 'welcome',
                code,
                role: 0,
                token: takeover.token,
                public: takeover.setup.public,
              })
              channel.send('saved')
              // Allow the receipt to flush. The old owner will disconnect
              // everyone as soon as it arrives, releasing the original code.
              window.setTimeout(disconnected, 500)
              return
            }
            if (
              data.type === 'welcome' &&
              !ready &&
              data.code === code &&
              (request.type === 'watch'
                ? data.role === 'tv'
                : typeof data.role === 'number' &&
                  data.role >= 1 &&
                  data.role < MAX_PLAYERS &&
                  Number.isInteger(data.role) &&
                  /^guest-[A-Z2-9]{32}$/.test(data.token))
            ) {
              ready = true
            } else if (!validResponse(data, request.type === 'watch') || (!ready && data.type !== 'error')) {
              return fail('Invalid room data.')
            }
            // Welcome alone doesn't restore a turn. Keep the connection
            // deadline until the first board, including when resuming.
            if (data.type === 'state') {
              if (data.probe !== undefined && (probeTimer === undefined || data.probe !== probe)) return
              clearTimeout(timeout)
              receivedState = true
              if (data.probe === probe) {
                clearTimeout(probeTimer)
                probeTimer = undefined
                // This ordered channel sent these strokes after the sync
                // request. The host's snapshot predates them.
                const ink = pendingInk
                pendingInk = []
                return receive(data, ink)
              }
            }
            if (data.type === 'error' && data.fatal) {
              if (!ready && request.type === 'joinPublic') return search()
              return fail(data.message)
            }
            receive(data)
          } catch {
            fail('Invalid room data.')
          }
        })
        function ended() {
          if (!current() || link !== channel || fallback()) return
          if (approval && !ready) return relayFailed()
          if (!ready && request.type === 'joinPublic') return search()
          disconnected()
        }
        channel.on('error', ended)
        channel.on('close', ended)
      }
      client.on('error', (err) => {
        if (!current()) return
        // Per-channel handlers own ICE failure, including temporary signaling offers.
        if (!host && err.type === 'webrtc' && (link || usingRelay)) return
        // A failed incoming negotiation must not end an existing match.
        if (ready && host && (err.type === 'webrtc' || err.type === 'peer-unavailable')) return
        // Signaling loss is followed by 'disconnected'. Established data
        // channels can keep working while the host restores its listing.
        if (ready && ['network', 'socket-error', 'socket-closed'].includes(err.type)) return
        if (ready || request.type === 'resume') return disconnected()
        if (err.type === 'peer-unavailable' || err.type === 'unavailable-id') {
          if (request.type === 'joinPublic') return search()
          if ((request.type !== 'join' || attempts < 1) && attempts++ < 6) {
            peer = undefined
            client.destroy()
            retry = window.setTimeout(dial, 1250)
            return
          }
          return fail('Room not found. Check the code and try again.')
        }
        fail('Couldn’t reach the game service. Check your internet connection.')
      })
      client.on('disconnected', () => {
        if (!current()) return
        if (!ready) return disconnected()
        if (!host) {
          if (!link?.open) return disconnected()
          if (!document.hidden) refresh()
          return
        }
        clearTimeout(signalRetry)
        clearTimeout(signalDeadline)
        signalRetry = window.setTimeout(() => {
          if (!current() || !client.disconnected) return
          signalDeadline = window.setTimeout(disconnected, 10_000)
          try {
            client.reconnect()
          } catch {
            disconnected()
          }
        }, 750)
      })
      client.on('close', () => {
        if (current()) disconnected()
      })
    } catch (error) {
      fail(error instanceof RangeError ? error.message : 'This browser can’t connect to another screen.')
    }
  }

  queueMicrotask(request.type === 'joinPublic' ? search : dial)
  return {
    refresh,
    save() {
      room?.save()
    },
    send(message: Request) {
      if (closed) return
      if (room) room.play(message)
      else if (link?.open && ready) {
        if (probeTimer !== undefined && message.type === 'ink') pendingInk.push(message.ink)
        sendTo(link, message)
      }
      if (message.type === 'leave') close(true)
    },
    close() {
      close()
    },
  }
}
