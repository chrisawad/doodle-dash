import { useState } from 'react'
import { Minus, Plus } from 'lucide-react'
import { Star } from './Art.tsx'
import { MAX_TURN_SECONDS, TURN_SECONDS, type Difficulty } from './game.ts'

export function useGameOptions(initial?: {
  difficulty: Difficulty
  rounds: number
  seconds: string
  timed?: boolean
}) {
  const [difficulty, choose] = useState<Difficulty>(initial?.difficulty ?? 'easy')
  const [rounds, setRounds] = useState(initial?.rounds ?? 3)
  const [seconds, setSeconds] = useState(initial?.seconds ?? String(TURN_SECONDS))
  const [timed, setTimed] = useState(initial?.timed ?? false)
  return { difficulty, choose, rounds, setRounds, seconds, setSeconds, timed, setTimed }
}

export function GameOptions({ options, busy = false, fun = false }: {
  options: ReturnType<typeof useGameOptions>
  busy?: boolean
  fun?: boolean
}) {
  const { difficulty, choose, rounds, setRounds, seconds, setSeconds, timed, setTimed } = options
  const adjust = (delta: number) =>
    setSeconds(String(Math.max(1, Math.min(MAX_TURN_SECONDS, Math.round(Number(seconds)) + delta))))
  return (
    <>
      <fieldset className="levels-field" disabled={busy}>
        <legend>Difficulty</legend>
        <div className="options levels">
          {(['easy', 'medium', 'hard'] as const).map((level, i) => (
            <div key={level}>
              <input
                type="radio"
                className="sr"
                id={level}
                name="difficulty"
                value={level}
                checked={difficulty === level}
                onChange={() => choose(level)}
              />
              <label htmlFor={level}>
                <span className="stars">
                  {Array.from({ length: i + 1 }, (_, k) => (
                    <Star key={k} />
                  ))}
                </span>
                {level}
              </label>
            </div>
          ))}
        </div>
      </fieldset>
      {fun ? (
        <label className="mode-switch" htmlFor="timed">
          <span className="mode-icon" aria-hidden="true">⏱️</span>
          Turn timer
          <input
            type="checkbox"
            {...{ switch: '' }}
            role="switch"
            id="timed"
            checked={timed}
            onChange={(event) => setTimed(event.target.checked)}
          />
        </label>
      ) : (
        <div className="round-line">
          <label htmlFor="rounds">Rounds</label>
          <div className="stepper">
            <button
              type="button"
              aria-label="Fewer rounds"
              disabled={busy || rounds === 1}
              onClick={() => setRounds((n) => n - 1)}
            >
              <Minus />
            </button>
            <output id="rounds" name="rounds">
              {rounds}
            </output>
            <button
              type="button"
              aria-label="More rounds"
              disabled={busy || rounds === 10}
              onClick={() => setRounds((n) => n + 1)}
            >
              <Plus />
            </button>
          </div>
        </div>
      )}
      {(!fun || timed) && (
        <div className="round-line duration">
          <label htmlFor="seconds">Seconds per turn</label>
          <div className="stepper">
            <button
              type="button"
              aria-label="Subtract 15 seconds"
              disabled={busy || Number(seconds) <= 1}
              onClick={() => adjust(-15)}
            >
              <Minus />
            </button>
            <input
              id="seconds"
              type="number"
              inputMode="numeric"
              min={1}
              max={MAX_TURN_SECONDS}
              disabled={busy}
              required
              value={seconds}
              onFocus={(event) => event.target.select()}
              onChange={(event) => setSeconds(event.target.value)}
            />
            <button
              type="button"
              aria-label="Add 15 seconds"
              disabled={busy || Number(seconds) >= MAX_TURN_SECONDS}
              onClick={() => adjust(15)}
            >
              <Plus />
            </button>
          </div>
        </div>
      )}
    </>
  )
}
