import { useImperativeHandle, useRef, useState, type FormEvent, type Ref } from 'react'
import {
  ArrowRight,
  ArrowLeft,
  Minus,
  Plus,
  Smartphone,
  ArrowLeftRight,
  KeyRound,
  LockKeyhole,
  Globe,
  PartyPopper,
  Trophy,
  Copy,
  Check,
} from 'lucide-react'
import { QRCodeSVG } from 'qrcode.react'
import {
  createFunGame, createGame, MAX_TURN_SECONDS, TURN_SECONDS, validateName, validateNames, type Difficulty,
} from './game.ts'
import { start, connect, useSession, clearError } from './session.ts'
import { Face, Star } from './Art.tsx'
import { KidsSwitch } from './Kids.tsx'

type Mode = 'local' | 'create' | 'join' | 'watch'
export type SetupDraft = {
  mode: Mode
  rounds: number
  casual: boolean
  timed: boolean
  seconds: string
  difficulty: Difficulty
  visibility: 'private' | 'public'
  room?: string
}
type NameField = 'player' | 'p2'
const namePrefix = 'dd-name:'
function loadNames() {
  const names = { player: '', p2: '' }
  try {
    names.player = localStorage.getItem(namePrefix + 'player')?.slice(0, 16) ?? ''
    names.p2 = localStorage.getItem(namePrefix + 'p2')?.slice(0, 16) ?? ''
  } catch {
    // Storage can be disabled in private browsing.
  }
  return names
}

const submitLabels = {
  local: 'Start game',
  create: 'Create room',
  join: 'Join game',
  watch: 'Watch game',
}

function Phones({ pair = false }: { pair?: boolean }) {
  return pair ? (
    <svg
      viewBox="0 0 36 30"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.6"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <g transform="rotate(-9 9 15)">
        <rect x="3" y="4" width="12" height="22" rx="2.5" />
        <path d="M8 22H10" />
      </g>
      <g transform="rotate(9 27 15)">
        <rect x="21" y="4" width="12" height="22" rx="2.5" />
        <path d="M26 22H28" />
      </g>
    </svg>
  ) : (
    <span className="pass-icon">
      <Smartphone />
      <ArrowLeftRight />
    </span>
  )
}

export function CopyLink({ href, label = 'Copy link' }: { href: string; label?: string }) {
  const [result, show] = useState('')
  return (
    <>
      <button
        type="button"
        className="btn quiet"
        aria-label={label}
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(href)
            show('Copied!')
          } catch {
            show('Select and copy the link below.')
          }
          window.setTimeout(() => show(''), 3500)
        }}
      >
        {result === 'Copied!' ? <Check /> : <Copy />}
        <span role="status">{result || label}</span>
      </button>
      {result.length > 10 && <p className="url">{href}</p>}
    </>
  )
}
export function Waiting() {
  const { code, isPublic } = useSession()
  if (isPublic) {
    return (
      <section className="panel center">
        <Globe className="public-badge" aria-hidden="true" />
        <h2>Public game</h2>
        <p className="waiting" role="status">
          Waiting for another player…
        </p>
        <p>Your game is open. Keep this screen open for someone with the same settings, or tap Leave.</p>
      </section>
    )
  }
  const href = new URL(import.meta.env.BASE_URL + '?join=' + code, location.origin).href
  return (
    <section className="panel center">
      <h2>Invite a player</h2>
      <p>Scan with the other phone or join with this code.</p>
      <QRCodeSVG value={href} marginSize={2} size={166} fgColor="#202031" title="Scan to join this game" />
      <strong className="room-code">{code}</strong>
      <CopyLink href={href} label="Copy invite link" />
      <p className="waiting" role="status">
        Waiting for player 2…
      </p>
    </section>
  )
}
export function Setup({ mode, onMode, initial, ref }: {
  mode: Mode
  onMode: (mode: Mode) => void
  initial?: SetupDraft
  ref: Ref<() => SetupDraft>
}) {
  const { status, error, relayPending } = useSession()
  const [rounds, setRounds] = useState(initial?.rounds ?? 3)
  const [casual, setCasual] = useState(initial?.casual ?? false)
  const [timed, setTimed] = useState(initial?.timed ?? false)
  const [seconds, setSeconds] = useState(initial?.seconds ?? String(TURN_SECONDS))
  const adjust = (delta: number) =>
    setSeconds(String(Math.max(1, Math.min(MAX_TURN_SECONDS, Math.round(Number(seconds)) + delta))))
  const [difficulty, choose] = useState<Difficulty>(initial?.difficulty ?? 'easy')
  const [issue, report] = useState('')
  const [visibility, setVisibility] = useState<'private' | 'public'>(initial?.visibility ?? 'private')
  const room = useRef<HTMLInputElement>(null)
  useImperativeHandle(ref, () => () => ({
    mode, rounds, casual, timed, seconds, difficulty, visibility, room: room.current?.value,
  }))
  const params = new URLSearchParams(location.search)
  const busy = status === 'connecting' || status === 'reconnecting'
  const local = mode === 'local'
  const fun = local && casual
  const watch = mode === 'watch'
  const joining = mode === 'join' || watch
  const publicGame = mode === 'create' && visibility === 'public'
  const nameFields: NameField[] = local ? ['player', 'p2'] : ['player']
  const [savedNames, setSavedNames] = useState(loadNames)
  function remember(field: NameField, value: string) {
    setSavedNames((current) => ({ ...current, [field]: value }))
    try {
      if (value) localStorage.setItem(namePrefix + field, value)
      else localStorage.removeItem(namePrefix + field)
    } catch {
      // Keep the fields usable even when this device cannot save them.
    }
  }

  const nameLabel = publicGame ? 'Your nickname' : 'Your name'
  const nameHint = publicGame ? 'Enter a nickname' : 'Enter your name'
  const submitLabel = publicGame ? 'Join public game' : submitLabels[mode]
  function change(value: Mode) {
    onMode(value)
    setVisibility('private')
    report('')
    clearError()
  }
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    if (fun) return start(createFunGame(difficulty, timed ? Number(seconds) : undefined))
    const form = event.currentTarget
    const values = new FormData(form)
    const names: [string, string] = [String(values.get('name') || ''), String(values.get('friend') || '')]
    const problem = local ? validateNames(names) : watch ? '' : validateName(names[0])
    if (problem) {
      report(problem)
      const target = local && !validateName(names[0]) ? 'friend' : 'name'
      form.querySelector<HTMLInputElement>(`[name="${target}"]`)?.focus()
      return
    }
    const code = String(values.get('room') || '')
      .trim()
      .toUpperCase()
    const turnSeconds = Number(seconds)
    if (local) start(createGame(names, difficulty, rounds, turnSeconds))
    else if (watch) connect({ type: 'watch', code })
    else if (publicGame) connect({ type: 'joinPublic', name: names[0], difficulty, rounds, turnSeconds })
    else if (mode === 'create') connect({ type: 'create', name: names[0], difficulty, rounds, turnSeconds })
    else connect({ type: 'join', code, name: names[0], invited: params.has('invite') })
  }

  return (
    <form
      className={mode === 'create' ? 'panel setup two-phones' : 'panel setup'}
      method="post"
      action={import.meta.env.BASE_URL}
      aria-label="Game setup"
      onSubmit={submit}
      onInput={() => {
        if (issue) report('')
        if (error) clearError()
      }}
    >
      {joining ? (
        <div className="join-head">
          <h2>{watch ? 'Watch on TV' : 'Join a game'}</h2>
          <p>Enter the code shown on the host’s phone.</p>
        </div>
      ) : (
        <fieldset disabled={busy}>
          <legend>Play mode</legend>
          <div className="options modes">
            {(['local', 'create'] as const).map((item, i) => (
              <div key={item}>
                <input
                  className="sr"
                  id={item}
                  type="radio"
                  name="mode"
                  value={item}
                  checked={mode === item}
                  onChange={() => change(item)}
                />
                <label htmlFor={item}>
                  <Phones pair={!!i} />
                  {i ? '2–8 phones' : 'Pass & play'}
                </label>
              </div>
            ))}
          </div>
        </fieldset>
      )}
      {local && (
        <fieldset>
          <legend className="sr">Pass &amp; play rules</legend>
          <div className="options visibility rules">
            <div>
              <input className="sr" type="radio" name="rules" id="scored" checked={!fun}
                onChange={() => setCasual(false)} />
              <label htmlFor="scored"><Trophy aria-hidden="true" />Keep score</label>
            </div>
            <div>
              <input className="sr" type="radio" name="rules" id="fun" checked={fun}
                onChange={() => setCasual(true)} />
              <label htmlFor="fun"><PartyPopper aria-hidden="true" />Just for fun</label>
            </div>
          </div>
          {fun && (
            <p className="fun-hint">Anyone can draw. Guess out loud and keep playing without names or scores.</p>
          )}
        </fieldset>
      )}
      {mode === 'create' && (
        <fieldset disabled={busy}>
          <legend className="sr">Game visibility</legend>
          <div className="options visibility">
            {(['private', 'public'] as const).map((value) => (
              <div key={value}>
                <input
                  className="sr"
                  id={value}
                  type="radio"
                  name="visibility"
                  value={value}
                  checked={visibility === value}
                  onChange={() => setVisibility(value)}
                />
                <label htmlFor={value}>
                  {value === 'private' ? <LockKeyhole aria-hidden="true" /> : <Globe aria-hidden="true" />}
                  {value === 'private' ? 'Private' : 'Public'}
                  {visibility === value && <Check aria-hidden="true" />}
                </label>
              </div>
            ))}
          </div>
        </fieldset>
      )}
      {!watch && (
        <fieldset hidden={fun} disabled={fun || busy}>
          <legend>{local ? 'Players' : nameLabel}</legend>
          {publicGame && (
            <p className="public-hint" id="public-hint">
              Other players see this name, your drawings and guesses. Use a nickname.
            </p>
          )}
          <div className="names">
            {nameFields.map((field, i) => (
              <div className="name-box" key={field}>
                <label htmlFor={'player' + i}>
                  <Face player={mode === 'join' ? 1 : i} />
                  <span className="sr">{local ? 'Player ' + (i + 1) : nameLabel}</span>
                </label>
                <input
                  id={'player' + i}
                  name={i ? 'friend' : 'name'}
                  type="text"
                  maxLength={16}
                  required
                  value={savedNames[field]}
                  onChange={(event) => remember(field, event.target.value)}
                  autoComplete={`section-${field} nickname`}
                  placeholder={local ? 'Player ' + (i + 1) : nameHint}
                  enterKeyHint={(!i && local) || joining ? 'next' : 'done'}
                  aria-invalid={!!issue}
                  aria-describedby={issue ? 'name-issue' : publicGame ? 'public-hint' : undefined}
                />
              </div>
            ))}
          </div>
          {issue && (
            <p role="alert" className="error" id="name-issue">
              {issue}
            </p>
          )}
        </fieldset>
      )}
      {!watch && <KidsSwitch />}
      {joining ? (
        <div className="code-input">
          <label htmlFor="room">Room code</label>
          <input
            id="room"
            ref={room}
            type="text"
            name="room"
            placeholder="ABCDE"
            defaultValue={initial?.room ?? params.get('join') ?? params.get('tv') ?? ''}
            autoCapitalize="characters"
            autoCorrect="off"
            spellCheck="false"
            required
            pattern="[A-Za-z2-9]{5}"
            minLength={5}
            maxLength={5}
            enterKeyHint="go"
          />
        </div>
      ) : (
        <>
          <fieldset disabled={busy}>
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
      )}
      {publicGame && (
        <p className="public-match">
          We’ll match your difficulty, rounds and timer or open a game for you.
        </p>
      )}
      {busy && relayPending && <p role="status">Room found. Connecting through the backup relay…</p>}
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
      <button className={publicGame ? 'btn primary public-action' : 'btn primary'} type="submit" disabled={busy}>
        {busy ? (publicGame ? 'Finding a game…' : 'Connecting…') : submitLabel}
        <ArrowRight aria-hidden="true" />
      </button>
      {!local && !publicGame && (
        <button
          className="text-action"
          type="button"
          onClick={() => change(joining && !watch ? 'create' : watch ? 'local' : 'join')}
        >
          {joining ? (
            <>
              <ArrowLeft />
              Back to setup
            </>
          ) : (
            <>
              <KeyRound />
              Join with a code
            </>
          )}
        </button>
      )}
    </form>
  )
}
