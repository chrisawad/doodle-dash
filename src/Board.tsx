import { useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react'
import { Check, Eraser, Trash2, Undo2 } from 'lucide-react'
import type { Ink, Stroke } from './protocol.ts'
import { paintStroke } from './paint.ts'
import './board.css'

const colors = [
  ['Black', '#202031', 'white'],
  ['Red', '#f13846'],
  ['Orange', '#ff8224'],
  ['Yellow', '#ffda31'],
  ['Green', '#15ac65'],
  ['Blue', '#2268ff', 'white'],
  ['Purple', '#843fde', 'white'],
  ['Pink', '#ff68b4'],
  ['Gray', '#8d94a6'],
  ['Brown', '#8c4b28', 'white'],
  ['Tan', '#db9e5e'],
  ['Peach', '#ffccaf'],
  ['Lime', '#a3dc30'],
  ['Teal', '#00aaa3'],
  ['Sky blue', '#60caff'],
  ['Lavender', '#c09afa'],
] as const
const sizes = [
  ['Thin', 6],
  ['Medium', 14],
  ['Thick', 32],
] as const
const width = 1000,
  height = 750

type Props = { strokes: Stroke[]; editable: boolean; onInk?: (ink: Ink) => void; children?: ReactNode }

export function addInk(strokes: Stroke[], ink: Ink): Stroke[] {
  switch (ink.type) {
    case 'stroke':
      return [...strokes, ink.stroke]
    case 'extend': {
      const last = strokes.at(-1)
      return last ? [...strokes.slice(0, -1), { ...last, points: last.points.concat(ink.points) }] : strokes
    }
    case 'undo':
      return strokes.slice(0, -1)
    case 'clear':
      return []
  }
}

function clamp(value: number, limit: number) {
  return Math.min(limit, Math.max(0, Math.round(value)))
}

// Use the native single tab stop where available, and roving tabIndex elsewhere.
function setupToolbar(bar: HTMLDivElement, id: string) {
  const items = Array.from(bar.querySelectorAll('button'))
  const listeners = new AbortController()
  const hints: HTMLElement[] = []
  if (!('focusGroup' in HTMLElement.prototype)) {
    items.forEach((item, i) => {
      item.tabIndex = i ? -1 : 0
    })
    bar.addEventListener(
      'focusin',
      (e) => {
        for (const item of items) item.tabIndex = e.target === item ? 0 : -1
      },
      { signal: listeners.signal },
    )
    bar.addEventListener(
      'keydown',
      (e) => {
        const i = items.indexOf(e.target as HTMLButtonElement)
        const delta = getComputedStyle(bar).direction === 'rtl' ? -1 : 1
        const next = { Home: 0, End: items.length - 1, ArrowLeft: i - delta, ArrowRight: i + delta }[e.key]
        if (next === undefined) return
        e.preventDefault()
        items[(next + items.length) % items.length].focus()
      },
      { signal: listeners.signal },
    )
  }
  if ('interestForElement' in HTMLButtonElement.prototype && CSS.supports('position-area', 'block-end')) {
    items.forEach((item, i) => {
      const hint = document.createElement('div')
      hint.id = id + '-hint-' + i
      hint.className = 'ink-hint'
      hint.popover = 'hint'
      hint.textContent = item.title
      item.removeAttribute('title')
      item.setAttribute('interestfor', hint.id)
      document.body.append(hint)
      hints.push(hint)
    })
  }
  return () => {
    listeners.abort()
    hints.forEach((hint, i) => {
      items[i].title = hint.textContent ?? ''
      items[i].removeAttribute('interestfor')
      hint.remove()
    })
  }
}

export default function Board({ strokes, editable, onInk, children }: Props) {
  const id = useId()
  const canvas = useRef<HTMLCanvasElement>(null)
  const toolbar = useRef<HTMLDivElement>(null)
  const [color, setColor] = useState(0)
  const [size, setSize] = useState(1)
  const [erasing, setErasing] = useState(false)
  const [cursor, setCursor] = useState([width / 2, height / 2])
  const [penDown, setPenDown] = useState(false)
  const [status, setStatus] = useState('')
  const pointer = useRef<{ id: number; last: number[]; points: number[]; frame: number } | null>(null)

  useLayoutEffect(() => {
    const ctx = canvas.current!.getContext('2d')!
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, width, height)
    for (const stroke of strokes) paintStroke(ctx, stroke)
  }, [strokes, editable])

  useLayoutEffect(() => {
    if (!toolbar.current) return
    const cleanup = setupToolbar(toolbar.current, id)
    const interrupt = () => {
      endStroke()
      setPenDown(false)
    }
    window.addEventListener('blur', interrupt)
    document.addEventListener('visibilitychange', interrupt)
    return () => {
      window.removeEventListener('blur', interrupt)
      document.removeEventListener('visibilitychange', interrupt)
      cleanup()
      if (pointer.current) cancelAnimationFrame(pointer.current.frame)
      pointer.current = null
    }
  }, [editable, id, onInk])

  const image = (
    <canvas id={id} ref={canvas} width={width} height={height} role="img" aria-label="Live drawing" />
  )
  if (!editable)
    return (
      <div className="ink-board">
        <div className="ink-frame">{image}</div>
      </div>
    )

  function start(points: number[]) {
    setStatus('')
    onInk?.({
      type: 'stroke',
      stroke: {
        color: erasing ? '#ffffff' : colors[color][1],
        width: sizes[size][1] * (erasing ? 3 : 1),
        points,
      },
    })
  }

  function toPoint(e: globalThis.PointerEvent, rect: DOMRect) {
    return [
      clamp(((e.clientX - rect.left) * width) / rect.width, width),
      clamp(((e.clientY - rect.top) * height) / rect.height, height),
    ]
  }

  function down(e: PointerEvent<HTMLButtonElement>) {
    if (e.button !== 0) return
    // Only one contact draws. Another finger may be resting outside the board,
    // and a missed up/cancel can leave a pointer ID after capture has ended.
    const active = pointer.current
    if (active && active.id !== e.pointerId && e.currentTarget.hasPointerCapture(active.id)) return
    endStroke()
    e.currentTarget.setPointerCapture(e.pointerId)
    setPenDown(false)
    const point = toPoint(e.nativeEvent, canvas.current!.getBoundingClientRect())
    pointer.current = { id: e.pointerId, last: point, points: [], frame: 0 }
    start(point)
  }

  // Keep high-frequency pen samples together in one network update per frame.
  function flush() {
    const active = pointer.current
    if (!active) return
    active.frame = 0
    if (active.points.length) onInk?.({ type: 'extend', points: active.points })
    active.points = []
  }

  function move(e: PointerEvent<HTMLButtonElement>) {
    const active = pointer.current
    if (active?.id !== e.pointerId) return
    const rect = canvas.current!.getBoundingClientRect()
    const samples = e.nativeEvent.getCoalescedEvents?.()
    for (const event of samples?.length ? samples : [e.nativeEvent]) {
      const point = toPoint(event, rect)
      if (point[0] === active.last[0] && point[1] === active.last[1]) continue
      active.points.push(...point)
      active.last = point
    }
    if (!active.frame) active.frame = requestAnimationFrame(flush)
  }

  function endStroke() {
    if (!pointer.current) return
    cancelAnimationFrame(pointer.current.frame)
    flush()
    pointer.current = null
  }

  function finish(e: PointerEvent<HTMLButtonElement>) {
    if (pointer.current?.id !== e.pointerId) return
    if (e.type === 'pointerup') move(e)
    endStroke()
  }

  function moveCursor(e: KeyboardEvent<HTMLButtonElement>) {
    if (pointer.current) return
    const [x, y] = cursor
    const step = e.shiftKey ? 40 : 10
    const point = {
      ArrowUp: [x, clamp(y - step, height)],
      ArrowDown: [x, clamp(y + step, height)],
      ArrowLeft: [clamp(x - step, width), y],
      ArrowRight: [clamp(x + step, width), y],
    }[e.key]
    if (!point) return
    e.preventDefault()
    setCursor(point)
    if (penDown) onInk?.({ type: 'extend', points: point })
  }

  function edit(type: 'undo' | 'clear') {
    if (!strokes.length || pointer.current) return
    onInk?.({ type })
    setStatus(type === 'clear' ? 'Drawing cleared.' : 'Last stroke removed.')
  }

  return (
    <div className="ink-board">
      <div className="ink-surface">
        <button
          type="button"
          className="ink-frame"
          aria-label="Drawing area"
          aria-pressed={penDown}
          aria-describedby={id + '-keys'}
          onPointerDown={down}
          onPointerMove={move}
          onPointerUp={finish}
          onPointerCancel={finish}
          onLostPointerCapture={finish}
          onContextMenu={(e) => e.preventDefault()}
          onKeyDown={moveCursor}
          onBlur={() => setPenDown(false)}
          onClick={(e) => {
            if (e.detail !== 0 || pointer.current) return
            if (!penDown) start(cursor)
            setPenDown(!penDown)
          }}
        >
          {image}
          <span
            className="ink-cursor"
            aria-hidden="true"
            style={{ left: (cursor[0] / width) * 100 + '%', top: (cursor[1] / height) * 100 + '%' }}
          />
        </button>
        <span className="ink-keys" id={id + '-keys'}>
          Move with arrow keys. Press Space to start or stop drawing.
        </span>
        {children}
      </div>
      <div
        className="ink-toolbar"
        role="toolbar"
        aria-label="Drawing tools"
        aria-controls={id}
        ref={toolbar}
        {...{ focusgroup: 'toolbar wrap' }}
      >
        <div className="ink-colors" role="group" aria-label="Ink color">
          {colors.map(([name, hex, checkColor], i) => (
            <button
              key={hex}
              type="button"
              aria-label={name}
              title={name}
              aria-pressed={!erasing && color === i}
              onClick={() => {
                setColor(i)
                setErasing(false)
              }}
            >
              <span style={{ backgroundColor: hex, color: checkColor }}>
                {!erasing && color === i && <Check size={18} strokeWidth={4} aria-hidden="true" />}
              </span>
            </button>
          ))}
        </div>
        <span role="separator" aria-orientation="vertical" />
        <div className="ink-sizes" role="group" aria-label="Brush size">
          {sizes.map(([name, px], i) => (
            <button
              key={name}
              type="button"
              aria-label={name + ' brush'}
              title={name + ' brush'}
              aria-pressed={size === i}
              onClick={() => setSize(i)}
            >
              <span style={{ width: px / 2 + 3 }} />
            </button>
          ))}
        </div>
        <span role="separator" aria-orientation="vertical" />
        <div className="ink-tools" role="group" aria-label="Editing">
          <button
            type="button"
            aria-label="Eraser"
            title="Eraser"
            aria-pressed={erasing}
            onClick={() => setErasing(!erasing)}
          >
            <Eraser aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-label="Undo"
            title="Undo"
            aria-disabled={!strokes.length}
            onClick={() => edit('undo')}
          >
            <Undo2 aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-label="Clear drawing"
            title="Clear drawing"
            aria-disabled={!strokes.length}
            onClick={() => edit('clear')}
          >
            <Trash2 aria-hidden="true" />
          </button>
        </div>
      </div>
      <span className="ink-status" role="status">
        {status}
      </span>
    </div>
  )
}
