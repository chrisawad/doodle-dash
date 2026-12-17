// Adapted from chrisawad/Tic-Tac-Toe at 1a57ba80bfa6e3d6fa31951dc7f350963c8d21c9, src/multiplayer.
// Keep the shared Worker's v1 two-browser admission contract. Every connection
// to a Doodle Dash room gets its own grant, including a returning player or TV.
import { util, type Peer, type DataConnection } from 'peerjs'
import { RelayCanceled, verifyRelayPlayer } from './turnstile.ts'
import type { Join } from './protocol.ts'

const game = 'doodle-dash-v1'
const endpoint = import.meta.env?.VITE_TURN_WORKER_URL as string | undefined
const directServers: RTCIceServer[] = [
  { urls: ['stun:stun.cloudflare.com:3478', 'stun:stun.l.google.com:19302'] },
]
const directRtcConfig: RTCConfiguration = { ...util.defaultConfig, iceServers: directServers }
export const peerOptions = { secure: true, debug: 0, ...(endpoint && { config: directRtcConfig }) } as const
export const relayEnabled = !!endpoint

// Only an answered call is eligible for a relay. Missing rooms never prompt.
export function onDirectRouteStalled(pc: RTCPeerConnection, signal: AbortSignal, retry: () => void) {
  let timer: ReturnType<typeof setTimeout> | undefined
  function answered() {
    if (!pc.remoteDescription || timer !== undefined) return
    timer = setTimeout(() => {
      if (pc.iceConnectionState !== 'connected' && pc.iceConnectionState !== 'completed') retry()
    }, 6000)
  }
  pc.addEventListener('signalingstatechange', answered, { signal })
  signal.addEventListener('abort', () => clearTimeout(timer), { once: true })
  answered()
}

function relayIceConfiguration(iceServers: unknown): RTCConfiguration {
  const servers: RTCIceServer[] = []
  if (Array.isArray(iceServers)) {
    for (const server of iceServers) {
      if (!server || typeof server.username !== 'string' || typeof server.credential !== 'string') continue
      const urls = [server.urls]
        .flat()
        .filter(
          (url): url is string =>
            typeof url === 'string' &&
            /^turns?:[\w.-]+:\d+(\?transport=(udp|tcp))?$/i.test(url) &&
            !/:53(?:\?|$)/.test(url),
        )
      if (urls.length) servers.push({ urls, username: server.username, credential: server.credential })
    }
  }
  if (!servers.length) throw new Error('No usable relay servers.')
  return { ...directRtcConfig, iceServers: [...directServers, ...servers], iceTransportPolicy: 'relay' }
}

// Offer metadata arrives over signaling even if the two devices cannot open a data channel.
function expireSignalingChannel(channel: DataConnection) {
  channel.on('error', () => {})
  const timer = setTimeout(() => channel.close(), 6000)
  channel.once('close', () => clearTimeout(timer))
}

function sendSignalingOffer(peer: Peer, target: string, label: string, metadata: Record<string, string>) {
  expireSignalingChannel(peer.connect(target, { label, serialization: 'json', metadata }))
}

type Purpose = 'join' | 'joinPublic' | 'resume' | 'watch'
type Grant = { peer: string; purpose: Purpose; token?: string; config: RTCConfiguration }
type Fields = Record<string, string>
const label = 'relay-admission-v1'
const verificationWindow = 120_000
const digestPattern = /^[a-f0-9]{64}$/
const failure = () => new Error('Relay unavailable.')
export function relayMessage(error?: unknown) {
  return error instanceof RelayCanceled
    ? 'The backup connection was canceled. Try again when both screens are ready.'
    : 'The backup connection couldn’t open. Keep the game open on both screens and try again, or switch networks.'
}

async function digest(value: string) {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value))
  return Array.from(new Uint8Array(bytes), (b) => b.toString(16).padStart(2, '0')).join('')
}

async function post(base: string, path: string, body: Fields, signal: AbortSignal) {
  const url = new URL(base, location.href)
  url.pathname = url.pathname.replace(/\/$/, '') + '/v1/' + path
  url.hash = url.search = ''
  return fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    credentials: 'omit',
    cache: 'no-store',
    referrerPolicy: 'no-referrer',
    redirect: 'error',
    signal: AbortSignal.any([signal, AbortSignal.timeout(path === 'credentials' ? 18_000 : 6000)]),
  })
}

async function result(response: Response) {
  if (!response.ok) throw failure()
  return response.json()
}

async function redeem(base: string, match: string, session: string, sitekey: string, signal: AbortSignal) {
  if (!session || !match || typeof sitekey !== 'string' || !sitekey) throw failure()
  const seat = { match, session }
  const turnstileToken = await verifyRelayPlayer(sitekey, await digest(match + ':' + session), signal)
  signal.throwIfAborted()
  let issued = await post(base, 'ticket', seat, signal)
  // The host can reach the Worker before the other browser claims its seat.
  while (issued.status === 409) {
    await new Promise((resolve) => setTimeout(resolve, 1000))
    signal.throwIfAborted()
    issued = await post(base, 'ticket', seat, signal)
  }
  const { ticket } = await result(issued)
  if (typeof ticket !== 'string' || !ticket) throw failure()
  const { iceServers } = await result(
    await post(base, 'credentials', { ...seat, ticket, turnstileToken }, signal),
  )
  return relayIceConfiguration(iceServers)
}

function nextReply(
  peer: Peer,
  target: string,
  game: string,
  commitment: string,
  phase: string,
  signal: AbortSignal,
) {
  return new Promise<string>((resolve, reject) => {
    signal.throwIfAborted()
    const done = () => {
      peer.off('connection', listen)
      signal.removeEventListener('abort', abort)
    }
    const abort = () => {
      done()
      reject(signal.reason)
    }
    function listen(ch: DataConnection) {
      const m = ch.metadata
      if (ch.label !== label || ch.peer !== target || m?.game !== game || m?.commitment !== commitment) return
      if (m.phase === 'canceled') {
        done()
        reject(new RelayCanceled())
      } else if (m.phase === 'denied') {
        done()
        reject(failure())
      } else if (m.phase === phase && typeof m.match === 'string') {
        done()
        resolve(m.match)
      }
    }
    peer.on('connection', listen)
    signal.addEventListener('abort', abort, { once: true })
  })
}

export async function requestMatchRelay(peer: Peer, target: string, join: Join, lifetime: AbortSignal) {
  const base = endpoint!
  const purpose = join.type
  const seatSecret = join.type === 'resume' ? join.token : ''
  const exchange = new AbortController()
  const signal = AbortSignal.any([lifetime, exchange.signal, AbortSignal.timeout(verificationWindow)])
  const secret = crypto.randomUUID()
  const commitment = await digest(secret)
  const proof = seatSecret ? await digest(commitment + ':' + seatSecret) : ''
  try {
    const [match] = await Promise.all([
      nextReply(
        peer,
        target,
        game,
        commitment,
        'offer',
        AbortSignal.any([signal, AbortSignal.timeout(25000)]),
      ),
      Promise.resolve().then(() =>
        sendSignalingOffer(peer, target, label, { phase: 'request', game, purpose, commitment, proof }),
      ),
    ])
    const [readyMatch, config] = await Promise.all([
      nextReply(peer, target, game, commitment, 'ready', signal),
      (async () => {
        const { session, sitekey } = await result(await post(base, 'join', { match, secret }, signal))
        return redeem(base, match, session, sitekey, signal)
      })(),
    ])
    if (readyMatch !== match) throw failure()
    return { config, match }
  } catch (error) {
    if (!lifetime.aborted && peer.open) {
      try {
        sendSignalingOffer(peer, target, label, { phase: 'cancel', game, purpose, commitment })
      } catch {
        /* The host also has a deadline. */
      }
    }
    throw error
  } finally {
    exchange.abort()
  }
}

export type Approved = Pick<Grant, 'purpose' | 'token'>
type HostInfo = {
  guests: string[]
  permits: (purpose: Purpose) => boolean
}

// Each host keeps separate, single-use approvals for its different guests.
// SDP metadata is visible to signaling, so prove a resume without exposing
// the saved seat token, a name, an answer or any other game data.
export function relayHost(peer: Peer, host: HostInfo, lifetime: AbortSignal) {
  const grants = new Map<string, Grant>()
  const pending = new Map<string, { commitment: string; abort: AbortController }>()
  lifetime.addEventListener('abort', () => grants.clear(), { once: true })
  return (ch: DataConnection, accept: (approved?: Approved) => void) => {
    const m = ch.metadata
    if (ch.label !== label) {
      if (m?.relayMatch === undefined) return accept()
      const grant = grants.get(m.relayMatch)
      if (
        !grant ||
        grant.peer !== ch.peer ||
        m.app !== game ||
        grant.purpose !== m.type ||
        !host.permits(grant.purpose) ||
        (grant.token && !host.guests.includes(grant.token))
      )
        return ch.close()
      grants.delete(m.relayMatch)
      // PeerJS is about to generate the answer. Change only this connection.
      try {
        ch.peerConnection.setConfiguration(grant.config)
      } catch {
        return ch.close()
      }
      return accept({ purpose: grant.purpose, token: grant.token })
    }
    expireSignalingChannel(ch)
    if (
      !endpoint ||
      lifetime.aborted ||
      m?.game !== game ||
      typeof m.commitment !== 'string' ||
      !digestPattern.test(m.commitment)
    )
      return
    const { commitment, purpose } = m
    const current = pending.get(ch.peer)
    if (m.phase === 'cancel' && current?.commitment === commitment) {
      current?.abort.abort()
      return
    }
    if (
      m.phase !== 'request' ||
      current ||
      pending.size >= 4 ||
      !/^doodle-dash-v1-[A-Z2-9]{24}$/.test(ch.peer)
    )
      return
    const reply = (phase: string, match = '') =>
      sendSignalingOffer(peer, ch.peer, label, { phase, game, commitment, match })
    const abort = new AbortController()
    pending.set(ch.peer, { commitment, abort })
    const signal = AbortSignal.any([lifetime, abort.signal, AbortSignal.timeout(verificationWindow)])
    void (async () => {
      if (!host.permits(purpose)) throw failure()
      let token: string | undefined
      if (purpose === 'resume') {
        for (const saved of host.guests) {
          if ((await digest(commitment + ':' + saved)) === m.proof) {
            token = saved
            break
          }
        }
        if (!token) throw failure()
      }
      const { match, session, sitekey } = await result(
        await post(
          endpoint,
          'matches',
          {
            game,
            hostPeer: peer.id,
            guestPeer: ch.peer,
            guestCommitment: commitment,
          },
          signal,
        ),
      )
      if (!match || typeof match !== 'string' || !session || typeof session !== 'string') throw failure()
      reply('offer', match)
      const config = await redeem(endpoint, match, session, sitekey, signal)
      signal.throwIfAborted()
      grants.set(match, { peer: ch.peer, purpose, token, config })
      // The other screen may still be verifying when this one finishes.
      setTimeout(() => grants.delete(match), verificationWindow)
      reply('ready', match)
    })()
      .catch((error) => {
        if (!lifetime.aborted && !abort.signal.aborted && peer.open) {
          try {
            reply(error instanceof RelayCanceled ? 'canceled' : 'denied')
          } catch {
            /* Peer left. */
          }
        }
      })
      .finally(() => pending.delete(ch.peer))
  }
}

// Control offers are observed by nextReply over signaling even when the
// browser can't open an RTC channel. They never carry game requests.
export function receiveOffer(ch: DataConnection) {
  if (ch.label === label) expireSignalingChannel(ch)
  else ch.close()
}

export function connectGuest(
  peer: Peer,
  target: string,
  join: Join,
  approval?: { config: RTCConfiguration; match: string },
) {
  const original = peer.options.config
  try {
    if (approval) peer.options.config = approval.config
    // Keep binary chunking for large drawings.
    return peer.connect(target, {
      reliable: true,
      metadata: {
        app: game,
        type: join.type,
        ...(approval && { relayMatch: approval.match }),
      },
    })
  } finally {
    peer.options.config = original
  }
}
