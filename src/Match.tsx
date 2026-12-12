import { useEffect, useState, useRef } from 'react'
import { ArrowRight, Check, Eye, EyeOff, LockKeyhole, RotateCcw, Send, Timer, Trophy } from 'lucide-react'
import { act, draw, replay, useSession } from './session.ts'
import Board from './Board.tsx'
import { Face } from './Art.tsx'
import { TURN_SECONDS, type Game } from './game.ts'
import { play } from './sound.ts'

function Clock({ game }: { game: Game }) {
  const { seat } = useSession()
  const time = () => Math.max(0, Math.min(TURN_SECONDS, Math.ceil((game.deadline - Date.now()) / 1000)))
  const [seconds, setSeconds] = useState(time)
  useEffect(() => {
    const tick = () => {
      setSeconds(time())
      if (!time() && seat === null) act({ type: 'timeout' })
    }
    tick()
    const id = setInterval(tick, 150)
    return () => clearInterval(id)
  }, [game.deadline, seat])
  useEffect(() => {
    if (seconds <= 5 && seconds > 0) play([400], 0.05)
  }, [seconds])
  return (
    <span
      className={'clock' + (seconds <= 10 ? ' urgent' : '')}
      role="timer"
      aria-label={seconds + ' seconds left'}
    >
      <Timer />
      {Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, '0')}
    </span>
  )
}
function Round({ game }: { game: Game }) {
  return (
    <div className="round-tag">
      Round {1 + Math.floor(game.turn / 2)} of {game.rounds} <span>·</span> {game.difficulty}
    </div>
  )
}

function Scores({ game }: { game: Game }) {
  return (
    <ul className="scores" aria-label="Scores">
      {game.names.map((name, i) => (
        <li key={i}>
          <Face player={i} />
          <span>{name}</span>
          <b>
            {game.scores[i]} <small>pts</small>
          </b>
          {game.phase === 'result' && <em>+{game.earned[i]}</em>}
        </li>
      ))}
    </ul>
  )
}

function Guesses({ who }: { who: string }) {
  const { miss } = useSession()
  const input = useRef<HTMLInputElement>(null)
  return (
    <form
      className="guess"
      action={import.meta.env.BASE_URL}
      method="post"
      onSubmit={(event) => {
        event.preventDefault()
        const field = input.current!
        if (!field.value.trim()) return
        act({ type: 'guess', text: field.value })
        field.value = ''
        field.focus()
      }}
    >
      <label htmlFor="guess">{who}, what’s your guess?</label>
      <div>
        <input
          type="text"
          id="guess"
          name="guess"
          required
          maxLength={100}
          placeholder="Type your guess"
          enterKeyHint="send"
          ref={input}
        />
        <button className="btn" aria-label="Send guess">
          <Send />
        </button>
      </div>
      <p role="status">{miss && <>“{miss}” didn’t match. Try again!</>}</p>
    </form>
  )
}
function Drawing({ game, artist }: { game: Game; artist: boolean }) {
  const { seat, strokes, miss } = useSession()
  const [reveal, show] = useState(seat !== null)
  const other = game.names[1 - (game.turn % 2)]
  const prompt = game.names[game.turn % 2] + ' is drawing'
  const watching = seat === 'tv'
  return (
    <section className={'play-area' + (watching ? ' tv-board' : '')}>
      <div className="game-row">
        {artist ? (
          <button className="secret" type="button" aria-pressed={reveal} onClick={() => show((v) => !v)}>
            {reveal ? (
              <>
                <EyeOff />
                {game.word}
              </>
            ) : (
              <>
                <Eye />
                Show word
              </>
            )}
          </button>
        ) : (
          <h2>{prompt}</h2>
        )}
        <Clock game={game} />
      </div>
      <Board strokes={strokes} editable={artist} onInk={draw} />
      {artist ? (
        <>
          <button className="btn primary solved" onClick={() => act({ type: 'solved' })}>
            <Check />
            Guessed it!
          </button>
          <p className="instruction" role="status">
            {miss ? other + ' guessed “' + miss + '”' : 'Tap when ' + other + ' guesses correctly out loud.'}
          </p>
        </>
      ) : watching ? (
        <p className="big">Guess the word!</p>
      ) : (
        <Guesses who={other} />
      )}
      <Scores game={game} />
      <Round game={game} />
    </section>
  )
}

export function Match({ game, exit }: { game: Game; exit: () => void }) {
  const { seat, strokes } = useSession()
  const { phase, names, turn, scores, rounds } = game
  const artist = seat === null || seat === turn % 2
  const drawer = names[turn % 2]
  const guesser = names[1 - (turn % 2)]
  const final = turn === rounds * 2 - 1
  const watching = seat === 'tv'
  useEffect(() => {
    if (phase === 'result') play(game.correct ? [523, 660, 784, 1047] : [392, 330, 220], 0.12)
    if (phase === 'finished') play([523, 659, 784, 880, 784, 1047], 0.14)
    if (phase === 'drawing') play([440, 660])
  }, [phase, game.correct])
  if (phase === 'drawing') return <Drawing game={game} artist={artist} />
  return (
    <section className={'panel center match ' + phase}>
      {phase !== 'finished' && <Round game={game} />}
      {(phase === 'handoff' || phase === 'choose') && !artist ? (
        <>
          <Face player={turn % 2} />
          <h2>{drawer} is picking a word…</h2>
          <p>{watching ? guesser + ' will guess.' : 'You’re guessing!'} The drawing will appear here.</p>
        </>
      ) : phase === 'handoff' ? (
        <>
          <Face player={turn % 2} />
          <h2>{seat === null ? 'Pass to ' + drawer : drawer + ', you’re up!'}</h2>
          <p>{guesser} will guess. Keep the next screen private.</p>
          <button className="btn primary" onClick={() => act({ type: 'ready' })}>
            I’m ready <ArrowRight />
          </button>
        </>
      ) : phase === 'choose' ? (
        <>
          <h2>Pick a word</h2>
          <p>
            <LockKeyhole size={17} /> Only you can see these. Pick one to start the {TURN_SECONDS}s clock.
          </p>
          <div className="choices">
            {game.choices.map((word, index) => (
              <button key={word} className="btn" onClick={() => act({ type: 'pick', index })}>
                {word}
                <ArrowRight />
              </button>
            ))}
          </div>
        </>
      ) : phase === 'result' ? (
        <>
          <h2>{game.correct ? guesser + ' guessed it!' : 'Time’s up!'}</h2>
          <p>
            The word was <strong className="word">{game.word}</strong>
          </p>
          {strokes.length > 0 && (
            <div className="drawing-review">
              <Board editable={false} strokes={strokes} />
            </div>
          )}
          {!game.correct && <p>No points this turn.</p>}
          <Scores game={game} />
          {!watching && (
            <button className="btn primary" onClick={() => act({ type: 'next' })}>
              {final ? 'Final scores' : 'Next turn'} <ArrowRight />
            </button>
          )}
        </>
      ) : phase === 'finished' ? (
        <>
          <Trophy className="trophy" size={76} fill="#ffda48" strokeWidth="1.8" />
          <p className="big">Final scores</p>
          <h2>{scores[0] === scores[1] ? 'It’s a tie!' : names[scores[1] > scores[0] ? 1 : 0] + ' wins!'}</h2>
          <Scores game={game} />
          {!watching && (
            <>
              {seat === 1 ? (
                <p>Waiting for {names[0]} to start another game.</p>
              ) : (
                <button className="btn primary" onClick={replay}>
                  <RotateCcw />
                  Play again
                </button>
              )}
              <button className="text-action" onClick={exit}>
                Back to setup
              </button>
            </>
          )}
        </>
      ) : null}
      {(phase === 'choose' || phase === 'handoff') && <Scores game={game} />}
    </section>
  )
}
