import { useLayoutEffect, useRef, useState } from 'react'
import { FastForward } from 'lucide-react'
import { paintStroke } from './paint.ts'
import type { Stroke } from './protocol.ts'
import { createReplay } from './replay.ts'

export function ReplayBadge() {
  return (
    <span className="replay-badge">
      <FastForward aria-hidden="true" fill="currentColor" />
      <span>4× replay</span>
      <span>Last drawing</span>
    </span>
  )
}

type Props = { strokes: Stroke[]; drawingMs?: number; tv?: boolean }

export function ArtReplay({ strokes, drawingMs, tv }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null)
  // One snapshot per turn. A ready tap or a presence update can resend the
  // same drawing in a fresh array while the loop is already running.
  const [art] = useState(strokes)
  useLayoutEffect(() => {
    const ctx = canvas.current!.getContext('2d')!
    const motion = matchMedia('(prefers-reduced-motion: no-preference)')
    const replay = createReplay(art, drawingMs)
    const start = performance.now()
    let animation = 0
    let hold = 0
    function stop() {
      cancelAnimationFrame(animation)
      clearTimeout(hold)
    }
    function render() {
      const elapsed = (performance.now() - start) % replay.cycle
      const lines = motion.matches ? replay.frame(elapsed) : art
      ctx.clearRect(0, 0, 1000, 750)
      for (const stroke of lines) paintStroke(ctx, stroke)
      if (!motion.matches) return
      if (elapsed >= replay.duration) hold = window.setTimeout(render, replay.cycle - elapsed)
      else animation = requestAnimationFrame(render)
    }
    function update() {
      stop()
      render()
    }
    motion.addEventListener('change', update)
    render()
    return () => {
      stop()
      motion.removeEventListener('change', update)
    }
  }, [art, drawingMs])

  return (
    <figure className="ink-board art-replay">
      {!tv && <figcaption><ReplayBadge /></figcaption>}
      <div className="ink-frame">
        <canvas ref={canvas} width="1000" height="750" role="img" aria-label="Previous drawing" />
      </div>
    </figure>
  )
}
