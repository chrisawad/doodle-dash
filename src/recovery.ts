import type { GroupSave } from '@chrisawad/multiplayer/group'
import { TURN_SECONDS, type Game } from './game.ts'
import type { DoodleRoom, Join, Stroke } from './protocol.ts'

type Seat = Extract<Join, { type: 'resume' }>
type Local = { game: Game; strokes: Stroke[] }
type Backup = { updated: number; local?: Local; seat?: Seat; host?: unknown; castId?: string }
const key = 'doodle-dash-recovery:' + location.pathname
const lifetime = 2 * 60 * 60 * 1000
let release: (() => void) | undefined
let owner = false
let backup: Backup | undefined
const volatile = new Map<string, string>()

// Keep the per-tab record even if the browser blocks persistent storage.
export function remember(key: string, value: unknown) {
  const text = value ? JSON.stringify(value) : null
  try {
    if (text) sessionStorage.setItem(key, text)
    else sessionStorage.removeItem(key)
    volatile.delete(key)
  } catch {
    // The host still needs its deck if a suspended connection is rebuilt
    // while the tab is alive but the browser blocks storage.
    if (text) volatile.set(key, text)
    else volatile.delete(key)
  }
}
export function read<T>(key: string): T | null {
  try {
    return JSON.parse(volatile.get(key) || sessionStorage.getItem(key) || 'null')
  } catch {
    return null
  }
}

// A waiting public host can search again if the service still holds the old
// registration. Never move a private room, a guest, or an existing match.
export function waitingPublicSearch(seat: Join): Extract<Join, { type: 'joinPublic' }> | undefined {
  if (seat.type !== 'resume' || !seat.token.startsWith('host-')) return
  const saved = read<GroupSave<DoodleRoom>>('doodle-dash-v1-' + seat.code)
  if (!saved || saved.code !== seat.code || saved.token !== seat.token ||
      saved.setup?.type !== 'create' || saved.setup.public !== true ||
      saved.game !== null || !Array.isArray(saved.guests) || saved.guests.length) return
  // Only these public fields may be sent to another host.
  const { name, difficulty, rounds, turnSeconds = TURN_SECONDS } = saved.setup
  return { type: 'joinPublic', name, difficulty, rounds, turnSeconds }
}

// In-memory recovery works during a network drop, but cannot survive a reload.
export function savedInTab(key: string) {
  try {
    return !volatile.has(key) && !!sessionStorage.getItem(key)
  } catch {
    return false
  }
}

// Only one tab writes the cold-start copy. Opening the game in a second tab
// must not steal a live seat or put a private prompt on a second screen.
function acquire(start: (acquired: boolean) => void) {
  if (!navigator.locks) return start(true)
  void navigator.locks
    .request(key, { ifAvailable: true }, (lock) => {
      if (!lock) return start(false)
      return new Promise<void>((resolve) => {
        release = resolve
        start(true)
      })
    })
    .catch(() => start(false))
}
function write() {
  if (!owner || !backup) return
  try {
    localStorage.setItem(key, JSON.stringify(backup))
  } catch {
    // A full quota shouldn't interrupt the match.
  }
}
export function checkpoint(data: Omit<Backup, 'updated'>) {
  const first = !backup
  backup = { ...data, castId: read<string>('dd-cast') ?? undefined, updated: Date.now() }
  if (first && !owner) {
    acquire((acquired) => {
      if (!acquired) return
      owner = true
      if (backup) write()
      else forget()
    })
  } else write()
}
export function rememberCast(castId?: string) {
  remember('dd-cast', castId)
  if (backup) {
    backup.castId = castId
    write()
  }
}
export function refreshBackup() {
  if (backup) {
    backup.updated = Date.now()
    write()
  }
}
export function forget() {
  if (owner) {
    try {
      localStorage.removeItem(key)
    } catch {
      // Storage disabled.
    }
  }
  owner = false
  backup = undefined
  release?.()
  release = undefined
}

export function recover(invite: string | null, resume: (saved: Backup) => void) {
  const local = read<Local>('dd-local')
  const seat = read<Seat>('dd-seat')
  const castId = read<string>('dd-cast') ?? undefined
  let saved: Backup | null
  if (seat?.type === 'resume' && typeof seat.token === 'string') {
    saved = { seat, castId, updated: Date.now(), host: read('doodle-dash-v1-' + seat.code) }
  } else if (local?.game) {
    saved = { local, castId, updated: Date.now() }
  } else {
    try {
      saved = JSON.parse(localStorage.getItem(key) || 'null')
    } catch {
      return false
    }
  }
  if (!saved || (!saved.seat && !saved.local?.game) || (invite !== null && invite !== saved.seat?.code)) {
    // A new invitation in this tab must never inherit the last game's TV.
    remember('dd-cast', null)
    return false
  }
  acquire((acquired) => {
    if (!acquired) {
      // Session storage can be cloned by Duplicate Tab. Do not resume its
      // seat or let the duplicate open the same TV connection later.
      if (seat) remember('doodle-dash-v1-' + seat.code, null)
      for (const name of ['dd-local', 'dd-seat', 'dd-screen', 'dd-cast']) remember(name, null)
      return
    }
    owner = true
    if (!saved || !Number.isFinite(saved.updated) || Date.now() - saved.updated > lifetime) return forget()
    backup = saved
    remember('dd-cast', saved.castId)
    if (saved.seat && saved.host) remember('doodle-dash-v1-' + saved.seat.code, saved.host)
    resume(saved)
  })
  return true
}
