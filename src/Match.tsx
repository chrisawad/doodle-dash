import { useEffect, useState, useRef } from 'react'
import { ArrowRight, Check, Eye, EyeOff, LockKeyhole, RotateCcw, Send, SlidersHorizontal, Timer, Trophy } from 'lucide-react'
import { act, draw, replay, useSession } from './session.ts'
import Board from './Board.tsx'
import { ArtReplay, ReplayBadge } from './ArtReplay.tsx'
import { hasReplay, replaySpeed } from './replay.ts'
import { Face, Star } from './Art.tsx'
import { GameOptions, useGameOptions } from './GameOptions.tsx'
import ghost from '../public/ghost.svg?inline'
import trophy from '../public/trophy.svg?inline'
import { Modal } from './Panels.tsx'
import { correctGuesser, turnDuration, type Game } from './game.ts'
import { TvInvite } from './Invite.tsx'
import { play } from './sound.ts'
import { KidsChoices, KidsSwitch, useKids, useWordHelp } from './Kids.tsx'

function Clock({ game }: { game: Game }) {
  const { seat } = useSession()
  const time = () => Math.max(0, Math.min(turnDuration(game), Math.ceil((game.deadline - Date.now()) / 1000)))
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
      {(seat === 'tv' || seat === 'mirror') && (
        <span className="time-track" aria-hidden="true">
          <span style={{ transform: 'scaleX(' + seconds / turnDuration(game) + ')' }} />
        </span>
      )}
    </span>
  )
}
function Queue({ game }: { game: Game }) {
  const { seat } = useSession()
  if (!game.queue?.length) return null
  return (
    <div className="next-game" role="status">
      <strong>Joining next game</strong> {game.queue.join(', ')}
      {game.phase !== 'drawing' && (
        <p>
          Everyone starts at Round 1 with 0 points.
          {seat === 0 && game.phase !== 'finished' && ' Open QR to start early.'}
        </p>
      )}
    </div>
  )
}

function Round({ game }: { game: Game }) {
  if (game.fun) return <div className="round-tag">Just for fun <span>·</span> {game.difficulty}</div>
  return (
    <div className="round-tag">
      Round {1 + Math.floor(game.turn / game.names.length)} of {game.rounds} <span>·</span> {game.difficulty}
      <Queue game={game} />
    </div>
  )
}

function Scores({ game }: { game: Game }) {
  if (game.fun) return null
  const group = game.names.length > 2
  return (
    <ul className={group ? 'scores group-scores' : 'scores'} aria-label="Scores">
      {game.names.map((name, i) => (
        <li key={name}>
          {!group && <Face player={i} />}
          <span>{name}</span>
          <b>
            {game.scores[i]} <small>pts</small>
          </b>
          {game.phase === 'result' && (!group || game.earned[i] > 0) && <em>+{game.earned[i]}</em>}
        </li>
      ))}
    </ul>
  )
}

function finalResult({ scores, names }: Game) {
  const high = Math.max(...scores)
  const winners = names.filter((_, i) => scores[i] === high)
  if (winners.length === 1) return winners[0] + ' wins!'
  if (winners.length === names.length) return 'It’s a tie!'
  return new Intl.ListFormat('en').format(winners) + ' tie for first!'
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
function SpokenGuess({ game, drawer }: { game: Game; drawer: number }) {
  const [picking, setPicking] = useState(false)
  const group = game.names.length > 2
  if (game.fun) {
    return (
      <div className="fun-actions">
        <button className="btn quiet" onClick={() => act({ type: 'reveal' })}>Reveal word</button>
        <button className="btn primary solved" onClick={() => act({ type: 'solved' })}>
          <Check aria-hidden="true" />Guessed it!
        </button>
      </div>
    )
  }
  return (
    <>
      <button
        className="btn primary solved"
        aria-haspopup={group ? 'dialog' : undefined}
        onClick={() => (group ? setPicking(true) : act({ type: 'solved' }))}
      >
        <Check aria-hidden="true" />
        Guessed it!
      </button>
      {picking && (
        <Modal title="Who guessed it?" close={() => setPicking(false)}>
          <div className="spoken-winners">
            {game.names.map((name, i) =>
              i === drawer ? null : (
                <button
                  key={name}
                  type="button"
                  className="btn"
                  onClick={() => {
                    setPicking(false)
                    act({ type: 'solved', guesser: i })
                  }}
                >
                  {name}
                </button>
              ),
            )}
          </div>
        </Modal>
      )}
    </>
  )
}

function Drawing({ game }: { game: Game }) {
  const { seat, strokes, miss } = useSession()
  const [reveal, show] = useState(seat !== null)
  const drawer = game.fun ? -1 : game.turn % game.names.length
  const artist = seat === null || seat === drawer
  const kids = useKids() && artist && reveal
  const help = useWordHelp(kids)
  const other = game.names.length === 2 ? game.names[1 - drawer] : undefined
  const prompt = game.fun ? 'Just for fun' : game.names[drawer] + ' is drawing'
  const watching = seat === 'tv' || seat === 'mirror'
  return (
    <section className={'play-area' + (watching ? ' tv-board' : '') + (game.fun ? ' casual' : '')}>
      <div className={kids ? 'game-row kids-row' : 'game-row'}>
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
        {kids && help.controls(game.word)}
        {game.deadline > 0 && <Clock game={game} />}
      </div>
      {kids && help.problem && <p role="status">{help.problem}</p>}
      <Board strokes={strokes} editable={artist} onInk={draw}>
        {artist && <div className="drawing-score"><Scores game={game} /><Round game={game} /></div>}
      </Board>
      {watching && <TvInvite />}
      {artist ? (
        <>
          {/* A departure can reassign a seat while the artist is choosing a winner. */}
          <SpokenGuess key={JSON.stringify([game.turn, game.names])} game={game} drawer={drawer} />
          <p className="instruction" role="status">
            {miss
              ? (other ?? 'Someone') + ' guessed “' + miss + '”'
              : 'Tap when ' + (other ?? 'someone') + ' says the answer.'}
          </p>
        </>
      ) : watching ? (
        game.fun ? (
          <div className="tv-cue">
            <p className="big">Guess the word!</p>
            <img src={ghost} alt="" />
          </div>
        ) : <p className="big">Guess the word!</p>
      ) : typeof seat === 'number' && seat < game.names.length ? (
        <Guesses who={game.names[seat]} />
      ) : (
        <p className="queued-notice">You’re watching. You’ll play in the next game.</p>
      )}
      {!artist && <Scores game={game} />}
      {!artist && !(game.fun && watching) && <Round game={game} />}
    </section>
  )
}

function NextGame({ game, close }: { game: Game; close: () => void }) {
  const options = useGameOptions({
    difficulty: game.difficulty,
    rounds: game.rounds,
    seconds: String(turnDuration(game)),
  })
  return (
    <Modal title="Next game" close={close}>
      <p>Everyone stays in this room. Scores reset when you start.</p>
      <form className="next-settings" onSubmit={(event) => {
        event.preventDefault()
        replay({ difficulty: options.difficulty, rounds: options.rounds, turnSeconds: Number(options.seconds) })
      }}>
        <GameOptions options={options} />
        <button type="submit" className="btn primary">Start next game <ArrowRight /></button>
      </form>
    </Modal>
  )
}

function Rematch({ game, host }: { game: Game; host: boolean }) {
  const [editing, edit] = useState(false)
  return (
    <>
      <button className="btn primary" onClick={() => replay()}>
        <RotateCcw />
        {game.queue?.length ? 'Start next game' : 'Play again'}
      </button>
      {host && (
        <button className="btn quiet" aria-haspopup="dialog" onClick={() => edit(true)}>
          <SlidersHorizontal /> Change game settings
        </button>
      )}
      {host && editing && <NextGame game={game} close={() => edit(false)} />}
    </>
  )
}

export function Match({ game, exit }: { game: Game; exit: () => void }) {
  const { seat, strokes, replaySpeed: localSpeed } = useSession()
  const kids = useKids()
  const { phase, names, turn, rounds } = game
  const drawerIndex = game.fun ? -1 : turn % names.length
  const artist = seat === null || seat === drawerIndex
  const drawer = names[drawerIndex]
  const guessing =
    names.length === 2 ? names[1 - drawerIndex] + ' will guess.' : 'The other players will guess.'
  const guesserIndex = correctGuesser(game)
  const guesser = names[guesserIndex]
  const final = !game.fun && turn === rounds * names.length - 1
  const queued = typeof seat === 'number' && seat >= names.length
  const watching = seat === 'tv' || seat === 'mirror' || queued
  useEffect(() => {
    if (phase === 'result') play(game.correct ? [523, 660, 784, 1047] : game.revealed ? [523, 659] : [392, 330, 220], 0.12)
    if (phase === 'finished') play([523, 659, 784, 880, 784, 1047], 0.14)
    if (phase === 'drawing') play([440, 660])
  }, [phase, game.correct])
  if (phase === 'drawing') return <Drawing game={game} />
  const replaying = !artist && hasReplay(game, strokes)
  const picking = game.fun
    ? phase === 'handoff' ? 'Who’s drawing next?' : 'Choosing a secret word…'
    : drawer + ' is picking a word…'
  if (replaying && (seat === 'tv' || seat === 'mirror')) {
    const speed = replaySpeed(game.replaySpeed)
    return (
      <section className="play-area tv-board replay-board">
        <div className="game-row"><ReplayBadge speed={speed} /><h2>{picking}</h2></div>
        <ArtReplay key={turn} strokes={strokes} drawingMs={game.drawingMs} speed={speed} tv />
        <TvInvite />
        <Scores game={game} />
        <Round game={game} />
      </section>
    )
  }
  return (
    <section className={'panel center match ' + phase + (replaying ? ' replay-board' : '')}>
      {queued && <p className="queued-notice">You’re watching. You’ll play in the next game.</p>}
      {phase !== 'finished' && <Round game={game} />}
      {(phase === 'handoff' || phase === 'choose') && !artist ? (
        <>
          {!replaying && <Face player={game.fun ? turn % 8 : drawerIndex} />}
          <h2>{picking}</h2>
          {replaying ? <ArtReplay key={turn} strokes={strokes} drawingMs={game.drawingMs} speed={localSpeed} /> : (
            <p>{game.fun ? 'Get ready to guess out loud!' : watching ? guessing : 'You’re guessing!'} The drawing will appear here.</p>
          )}
        </>
      ) : phase === 'handoff' ? (
        <>
          <Face player={game.fun ? turn % 8 : drawerIndex} />
          <h2>{game.fun ? 'Who’s drawing next?' : seat === null ? 'Pass to ' + drawer : drawer + ', you’re up!'}</h2>
          <p>{game.fun ? 'Hand the phone to anyone who wants to draw.' : guessing} Keep the next screen private.</p>
          <KidsSwitch />
          <button className="btn primary" onClick={() => act({ type: 'ready' })}>
            I’m ready <ArrowRight />
          </button>
        </>
      ) : phase === 'choose' ? (
        <>
          <h2>Pick a word</h2>
          <KidsSwitch />
          {kids ? (
            <KidsChoices choices={game.choices} />
          ) : (
            <>
              <p>
                <LockKeyhole size={17} /> Only you can see these.{' '}
                {turnDuration(game) ? 'Pick one to start the ' + turnDuration(game) + 's clock.' : 'Take your time.'}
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
          )}
        </>
      ) : phase === 'result' ? (
        <>
          {game.correct && guesser && (seat === 'tv' || seat === 'mirror') ? (
            <div className="round-winner" role="status">
              <Star />
              <h2>{guesser} guessed it!</h2>
              <strong>+{game.earned[guesserIndex]} pts</strong>
            </div>
          ) : (
            <h2>{game.correct ? (guesser ? guesser + ' guessed it!' : 'Guessed it!') : game.revealed ? 'Word revealed!' : 'Time’s up!'}</h2>
          )}
          <p>
            The word was <strong className="word">{game.word}</strong>
          </p>
          {strokes.length > 0 && (
            <div className="drawing-review">
              <Board editable={false} strokes={strokes} />
            </div>
          )}
          {!game.fun && !game.correct && <p>No points this turn.</p>}
          <Scores game={game} />
          {seat === 'tv' && <TvInvite />}
          {!watching && (
            <button className="btn primary" onClick={() => act({ type: 'next' })}>
              {final ? 'Final scores' : 'Next turn'} <ArrowRight />
            </button>
          )}
          {game.fun && !watching && <button className="text-action" onClick={exit}>Back to setup</button>}
        </>
      ) : phase === 'finished' ? (
        <>
          {seat === 'tv' || seat === 'mirror' ? (
            <img className="tv-trophy" src={trophy} alt="Trophy" />
          ) : (
            <Trophy className="trophy" size={76} fill="#ffda48" strokeWidth="1.8" />
          )}
          <p className="big">Final scores</p>
          <h2>{finalResult(game)}</h2>
          <Scores game={game} />
          <Queue game={game} />
          {queued && <p>Waiting for {names[0]} to start the next game.</p>}
          {!watching && (
            <>
              {seat !== 0 && seat !== null ? (
                <p>Waiting for {names[0]} to start another game.</p>
              ) : (
                <Rematch game={game} host={seat === 0} />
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
