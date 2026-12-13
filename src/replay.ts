import type { Game } from './game.ts'
import type { Stroke } from './protocol.ts'

export const REPLAY_SPEEDS = [1, 2, 4, 8, 16] as const
export type ReplaySpeed = (typeof REPLAY_SPEEDS)[number]

export function replaySpeed(value?: unknown): ReplaySpeed {
  return REPLAY_SPEEDS.find((speed) => speed === value) ?? 8
}

export function hasReplay(game: Game | null, strokes: Stroke[]) {
  return !!game && game.turn > 0 && (game.phase === 'handoff' || game.phase === 'choose') &&
    strokes.some((line) => line.color.toLowerCase() !== '#ffffff')
}

// Strokes have coordinates but no timestamps. Spread the turn over the path
// length so a sparse straight line moves as smoothly as a densely sampled curve.
export function createReplay(strokes: Stroke[], drawingMs?: number, speed?: ReplaySpeed) {
  // Older senders do not include timing. Keep their short preview.
  const duration = drawingMs === undefined ? 3000 : Math.max(1, drawingMs / replaySpeed(speed))
  const cycle = duration + 1200
  let total = 0
  const paths = strokes.map(({ points }) => {
    const distance = new Float64Array(points.length / 2)
    distance[0] = total
    for (let i = 2; i < points.length; i += 2) {
      total += Math.hypot(points[i] - points[i - 2], points[i + 1] - points[i - 1])
      distance[i / 2] = total
    }
    if (total === distance[0]) total += 20 // Give even a tap a moment of its own.
    return distance
  })

  function frame(elapsed: number): Stroke[] {
    const time = elapsed % cycle
    if (time >= duration) return strokes
    const at = total * time / duration
    const index = paths.findIndex((path) => path[path.length - 1] > at)
    if (index === -1) return strokes
    const visible = strokes.slice(0, index)
    const path = paths[index]
    if (at < path[0]) return visible
    const line = strokes[index]
    const end = path.findIndex((offset) => offset > at)
    const t = (at - path[end - 1]) / (path[end] - path[end - 1])
    const points = line.points.slice(0, end * 2)
    for (let i = end * 2; i < end * 2 + 2; i++) {
      const start = line.points[i - 2]
      points.push(start + (line.points[i] - start) * t)
    }
    visible.push({ ...line, points })
    return visible
  }
  return { frame, duration, cycle }
}
