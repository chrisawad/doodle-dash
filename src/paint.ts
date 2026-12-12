import type { Stroke } from './protocol.ts'

// The TV renderer and the drawing surface share the same 1000 × 750 coordinate system.
type Pen = Pick<
  CanvasRenderingContext2D,
  | 'beginPath'
  | 'moveTo'
  | 'quadraticCurveTo'
  | 'lineTo'
  | 'stroke'
  | 'arc'
  | 'fill'
  | 'lineWidth'
  | 'lineJoin'
  | 'lineCap'
> & { strokeStyle: unknown; fillStyle: unknown }

export function paintStroke(ctx: Pen, { points, color, width }: Stroke) {
  ctx.beginPath()
  if (points.length === 2) {
    ctx.arc(points[0], points[1], width / 2, 0, Math.PI * 2)
    ctx.fillStyle = color
    ctx.fill()
    return
  }
  ctx.lineWidth = width
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.strokeStyle = color
  ctx.moveTo(points[0], points[1])
  for (let i = 2; i < points.length - 2; i += 2) {
    const x = points[i],
      y = points[i + 1]
    ctx.quadraticCurveTo(x, y, (x + points[i + 2]) / 2, (y + points[i + 3]) / 2)
  }
  ctx.lineTo(points[points.length - 2], points[points.length - 1])
  ctx.stroke()
}
