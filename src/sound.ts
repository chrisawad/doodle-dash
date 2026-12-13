import { sendCastSound } from './cast.ts'

let audio: AudioContext | undefined
let output: GainNode | undefined
let onTV = false
let muted = false
try {
  muted = localStorage.getItem('dd-sound') === 'off'
} catch {
  /* optional */
}
export const soundOn = () => !muted
// A room's output route is temporary. Never change the artist's speech or
// saved sound preference. Disconnect queued notes but keep audio unlocked.
export function routeGameAudio(toTV: boolean) {
  onTV = toTV
  if (toTV) {
    output?.disconnect()
    output = undefined
  }
}
export function enableAudio() {
  if (!muted && window.AudioContext) {
    audio ??= new AudioContext()
    if (audio.state === 'suspended') void audio.resume()
  }
}
export function play(notes: number[], duration = 0.09) {
  if (muted) return
  // Only the sender attached to the receiver can deliver these notes.
  if (onTV) return void sendCastSound(notes, duration)
  if (!audio || audio.state !== 'running') return
  const ctx = audio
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
