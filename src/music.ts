// "Pencil Parade" — 32 bars in C at 100 bpm. Each character is a swung
// eighth note. Lowercase starts at middle C, uppercase one octave higher.
const score = [
  ['C6', 'e.g.a..g'], ['Am7', '..C.ba..'], ['Dm7', 'f.a.D..C'], ['G9', '..b..g..'],
  ['Em7', '.g.bD..b'], ['Am7', 'C..a..g.'], ['Dm7', '.f.a..d.'], ['G9', 'g....deg'],
  ['C6', 'a.g.e..g'], ['Am7', 'C...a.g.'], ['Dm7', 'f.a.D..E'], ['G9', 'D..b....'],
  ['F6', '.a.CE..D'], ['Em7', 'b..g..e.'], ['Dm7', '.f.a.g.f'], ['C6', 'e.......'],
  ['F6', '..a..g.f'], ['G9', 'd..f..g.'], ['Em7', 'b...g...'], ['Am7', '.e.g.a..'],
  ['F6', '..C..a.g'], ['Em7', 'e..g..b.'], ['Dm7', 'a..f..d.'], ['G9', '....dgab'],
  ['C6', 'C..ge..g'], ['Am7', 'a..C..E.'], ['Dm7', 'D.C.a..f'], ['G9', '..g..d..'],
  ['Em7', '.g.bD..b'], ['Am7', 'C..a..e.'], ['Dm7', '.f.aD..C'], ['G9', 'b..g..d.'],
] as const
// Bass and three-note guitar voicings in MIDI pitches.
const chords = {
  C6: [36, 52, 55, 57], Am7: [33, 52, 55, 60], Dm7: [38, 53, 57, 60],
  G9: [31, 53, 57, 59], Em7: [40, 50, 55, 59], F6: [41, 50, 57, 60],
}
const melody = 'c d ef g a bC D E'
const rate = 24_000
const beat = rate * 60 / 100
type Voice = 'keys' | 'pluck' | 'bass' | 'kick' | 'brush' | 'rim'

// Render short, reusable notes. A rounded attack and a taper at both ends
// keep the percussion and pitched notes free of clicks.
function sample(voice: Voice, pitch: number) {
  const length = { keys: 1.2, pluck: 0.45, bass: 0.81, kick: 0.24, brush: 0.09, rim: 0.13 }[voice]
  const wave = new Float32Array(rate * length)
  const frequency = 440 * 2 ** ((pitch - 69) / 12)
  const { sin, exp, PI } = Math
  let seed = 37
  let previous = 0
  for (let i = 0; i < wave.length; i++) {
    const t = i / rate
    const phase = 2 * PI * frequency * t
    let value: number
    if (voice === 'keys') {
      // Soft tine piano with a little mallet attack.
      value = exp(-4 * t) * (sin(phase + 0.42 * exp(-12 * t) * sin(2 * phase)) +
        0.22 * sin(2.006 * phase) + 0.18 * exp(-23 * t) * sin(4.18 * phase))
    } else if (voice === 'pluck') {
      value = exp(-10 * t) * (sin(phase) + 0.42 * sin(2.002 * phase) + 0.25 * exp(-15 * t) * sin(3 * phase))
    } else if (voice === 'bass') {
      value = exp(-4.5 * t) * (sin(phase) + 0.55 * sin(phase * 2) + 0.2 * sin(phase * 3))
    } else if (voice === 'kick') {
      value = exp(-21 * t) * sin(2 * PI * (62 * t + 1.6 * (1 - exp(-58 * t))))
    } else {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
      const noise = seed / 2147483648 - 1
      const rustle = noise - previous
      previous = noise
      value = voice === 'brush' ? rustle * exp(-48 * t)
        : (0.42 * rustle + sin(phase) + 0.51 * sin(1.52 * phase)) * exp(-44 * t)
    }
    wave[i] = value * Math.min(1, i / (pitch ? 140 : 28), (wave.length - i) / 850)
  }
  return wave
}

// Mix once into a mono loop. Wrap note tails and room reflections onto the
// downbeat, so the join has exactly the same timing as every other bar.
export async function renderMusic(ctx: BaseAudioContext) {
  const buffer = ctx.createBuffer(1, score.length * 4 * beat, rate)
  const mix = buffer.getChannelData(0)
  const samples = new Map<string, Float32Array>()
  function add(voice: Voice, pitch: number, at: number, volume: number) {
    const key = voice + pitch
    let wave = samples.get(key)
    if (!wave) {
      wave = sample(voice, pitch)
      samples.set(key, wave)
    }
    let frame = Math.round(at * beat) % mix.length
    for (let i = 0; i < wave.length; i++) {
      mix[frame++] += wave[i] * volume
      if (frame === mix.length) frame = 0
    }
  }
  let deadline = performance.now() + 9
  for (let bar = 0; bar < score.length; bar++) {
    const [chord, phrase] = score[bar]
    const [root, ...strings] = chords[chord]
    const bridge = bar >= 16 && bar < 24
    const fill = bar % 8 === 7
    for (let step = 0; step < 8; step++) {
      const at = bar * 4 + Math.floor(step / 2) + (step % 2 ? 0.56 : 0)
      const note = melody.indexOf(phrase[step])
      if (note >= 0) {
        const level = step % 2 ? 0.021 : 0.026
        add('keys', note + 60, at, level)
        add('keys', note + 60, at + 0.76, level * 0.13)
      }
      if (step === 0 || step === 4) {
        const pitch = step === 0 ? root : root + (bar % 3 === 1 ? 12 : 7)
        add('bass', pitch, at, 0.024)
        if (!bridge || step === 0) add('kick', 0, at, 0.018)
      }
      if (step === 7 && bar % 2) {
        const next = chords[score[(bar + 1) % score.length][0]][0]
        add('bass', next + (root > next ? 2 : -1), at, 0.012)
      }
      if (step === 1 || step === 5 || (!bridge && step === 3 && bar % 2 === 0)) {
        strings.forEach((pitch, i) => add('pluck', pitch, at + i * 0.018, step === 3 ? 0.004 : 0.008))
      }
      if (step % 2 || (bar >= 8 && !bridge)) add('brush', 0, at, step % 2 ? 0.006 : 0.003)
      if (step === 2 || step === 6 || (fill && step === 7)) {
        add('rim', 74, at + 0.012, bridge || step === 7 ? 0.004 : 0.008)
      }
      if (performance.now() >= deadline) {
        const { scheduler } = globalThis as typeof globalThis & { scheduler?: { yield?: () => Promise<void> } }
        if (scheduler?.yield) await scheduler.yield()
        else await new Promise(resolve => setTimeout(resolve, 0))
        deadline = performance.now() + 9
      }
    }
  }
  return buffer
}

// The audio device owns the loop clock. Drawing updates, handoffs and replay
// frames do not schedule notes or replace a playing source.
export class MusicLoop {
  private track?: Promise<AudioBuffer>
  private context?: AudioContext
  private source?: AudioBufferSourceNode
  private level?: AudioParam
  private started = 0
  private offset = 0
  private speaking = false

  get playing() {
    return !!this.source && this.context?.state === 'running'
  }

  setOutput(ctx?: AudioContext, reset = false) {
    if (reset) this.offset = 0
    if (this.context === ctx) return
    if (this.source && this.context && this.level) {
      const now = this.context.currentTime
      if (!reset) this.offset = (now - this.started) % this.source.buffer!.duration
      this.level.cancelScheduledValues(now)
      this.level.setTargetAtTime(0, now, reset ? 0.045 : 0.01)
      this.source.stop(now + (reset ? 0.25 : 0.06))
      this.source = undefined
      this.level = undefined
    }
    this.context = ctx
    if (!ctx) return
    // Muting, switching screens or leaving during rendering must not start
    // audio later. A rapid off/on can reuse the same in-flight render.
    this.track ??= renderMusic(ctx)
    void this.track.then(buffer => {
      if (this.context !== ctx || this.source || ctx.state === 'closed') return
      const source = ctx.createBufferSource()
      const level = ctx.createGain()
      source.buffer = buffer
      source.loop = true
      source.connect(level).connect(ctx.destination)
      const now = ctx.currentTime
      level.gain.setValueAtTime(0, now)
      level.gain.setTargetAtTime(this.speaking ? 0.16 : 1, now, 0.06)
      source.start(now, this.offset)
      this.started = now - this.offset
      this.level = level.gain
      this.source = source
    }).catch(() => {
      // The game and its short cues still work if a device cannot mix music.
      this.track = undefined
      if (this.context === ctx) this.context = undefined
    })
  }

  speech(active: boolean) {
    this.speaking = active
    this.duck(0)
  }

  duck(seconds: number) {
    if (!this.context || !this.level) return
    const now = this.context.currentTime
    this.level.cancelScheduledValues(now)
    if (seconds) this.level.setTargetAtTime(this.speaking ? 0.16 : 0.38, now, 0.018)
    this.level.setTargetAtTime(this.speaking ? 0.16 : 1, now + seconds, this.speaking ? 0.02 : 0.13)
  }
}
