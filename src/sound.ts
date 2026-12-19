import { castActive, sendCastMusic, sendCastSound } from './cast.ts'
import { MusicLoop } from './music.ts'

let audio: AudioContext | undefined
let output: GainNode | undefined
let onTV = false
let muted = false
const music = new MusicLoop()
let inMatch = false
let privateGuest = false
let preference: boolean | undefined
try {
  muted = localStorage.getItem('dd-sound') === 'off'
  const saved = localStorage.getItem('dd-music')
  if (saved === 'on' || saved === 'off') preference = saved === 'on'
} catch {
  /* optional */
}
export const soundOn = () => !muted
// Start with one soundtrack per private room. A guest can opt in locally,
// and anyone who casts controls the TV from their own phone.
export const musicOn = () => preference ?? (!privateGuest || castActive())

function syncMusic() {
  const audible = inMatch && musicOn() && !onTV && !muted && !document.hidden
  music.setOutput(audible ? audio : undefined, !inMatch)
}
export function setMusicScene(active: boolean, guest: boolean) {
  inMatch = active
  privateGuest = guest
  syncMusic()
}
export function changeMusic(enabled: boolean) {
  preference = enabled
  try {
    localStorage.setItem('dd-music', enabled ? 'on' : 'off')
  } catch {
    // A private browsing session can still change the music.
  }
  syncMusic()
  sendCastMusic(enabled && !muted)
}
export function speechActive(active: boolean) {
  music.speech(active)
}
function restoreMusic() {
  syncMusic()
  if (!document.hidden && inMatch && !onTV && musicOn() && audio?.state === 'suspended') {
    void audio.resume().catch(() => {})
  }
}
document.addEventListener('visibilitychange', restoreMusic)
window.addEventListener('pagehide', () => music.setOutput(undefined))
window.addEventListener('pageshow', restoreMusic)

// A room's output route is temporary. Never change the artist's speech or
// saved sound preference. Disconnect queued notes but keep audio unlocked.
export function routeGameAudio(toTV: boolean) {
  onTV = toTV
  syncMusic()
  if (toTV) {
    output?.disconnect()
    output = undefined
  }
}
export function enableAudio() {
  if (!muted && window.AudioContext) {
    try {
      if (!audio || audio.state === 'closed') {
        audio = new AudioContext()
        syncMusic()
      }
      if (audio.state === 'suspended') void audio.resume().catch(() => {})
    } catch {
      // Playback can be unavailable or blocked by the device.
    }
  }
}
export function play(notes: number[], duration = 0.09) {
  if (muted) return
  // Only the sender attached to the receiver can deliver these notes.
  if (onTV) return void sendCastSound(notes, duration)
  if (!audio || audio.state !== 'running') return
  const ctx = audio
  music.duck(notes.length * duration)
  if (!output) {
    output = ctx.createGain()
    output.connect(ctx.destination)
  }
  const speakers = output
  notes.forEach((hz, i) => {
    const start = ctx.currentTime + i * duration
    const o = ctx.createOscillator()
    const g = ctx.createGain()
    o.frequency.value = hz
    g.gain.setValueAtTime(0.001, start)
    g.gain.exponentialRampToValueAtTime(0.075, start + 0.01)
    g.gain.exponentialRampToValueAtTime(0.001, start + duration + 0.045)
    o.connect(g).connect(speakers)
    o.start(start)
    o.stop(start + duration + 0.05)
  })
}
export function toggleAudio() {
  muted = !muted
  syncMusic()
  sendCastMusic(!muted && musicOn())
  if (muted) {
    void sendCastSound([], 0)
    if (audio) void audio.close().catch(() => {})
    audio = undefined
    output = undefined
  }
  try {
    localStorage.setItem('dd-sound', muted ? 'off' : 'on')
  } catch {
    /* optional */
  }
  enableAudio()
  play([520, 660])
  return !muted
}
