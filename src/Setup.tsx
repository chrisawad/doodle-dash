import { useState, type FormEvent } from 'react'
import {
  ArrowRight,
  ArrowLeft,
  Minus,
  Plus,
  Smartphone,
  ArrowLeftRight,
  KeyRound,
  Copy,
  Check,
} from 'lucide-react'
import { QRCodeSVG } from 'qrcode.react'
import { validateName, validateNames, type Difficulty } from './game.ts'
import { start, connect, useSession, clearError } from './session.ts'
import { Face, Star } from './Art.tsx'

type Mode = 'local' | 'create' | 'join' | 'watch'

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
  const { code } = useSession()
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
export function Setup({ mode, onMode }: { mode: Mode; onMode: (mode: Mode) => void }) {
  const { status, error } = useSession()
  const [rounds, setRounds] = useState(3)
  const [difficulty, choose] = useState<Difficulty>('easy')
  const [issue, report] = useState('')
  const params = new URLSearchParams(location.search)
  const busy = status === 'connecting' || status === 'reconnecting'
  const local = mode === 'local'
  const watch = mode === 'watch'
  const joining = mode === 'join' || watch
  function change(value: Mode) {
    onMode(value)
    report('')
    clearError()
  }
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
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
    if (local) start(names, difficulty, rounds)
    else if (watch) connect({ type: 'watch', code })
    else if (mode === 'create') connect({ type: 'create', name: names[0], difficulty, rounds })
    else connect({ type: 'join', code, name: names[0] })
  }

  return (
    <form
      className="panel setup"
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
        <fieldset>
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
                  {i ? 'Two phones' : 'Pass & play'}
                </label>
              </div>
            ))}
          </div>
        </fieldset>
      )}
      {!watch && (
        <fieldset>
          <legend>{local ? 'Players' : 'Your name'}</legend>
          <div className="names">
            {(local ? [0, 1] : [0]).map((i) => (
              <div className="name-box" key={i}>
                <label htmlFor={'player' + i}>
                  <Face player={mode === 'join' ? 1 : i} />
                  <span className="sr">{local ? 'Player ' + (i + 1) : 'Your name'}</span>
                </label>
                <input
                  id={'player' + i}
                  name={i ? 'friend' : 'name'}
                  type="text"
                  maxLength={16}
                  required
                  autoComplete={`section-p${i} nickname`}
                  placeholder={local ? 'Player ' + (i + 1) : 'Enter your name'}
                  enterKeyHint={(!i && local) || joining ? 'next' : 'done'}
                  aria-invalid={!!issue}
                  aria-describedby={issue ? 'name-issue' : undefined}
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
      {joining ? (
        <div className="code-input">
          <label htmlFor="room">Room code</label>
          <input
            id="room"
            type="text"
            name="room"
            placeholder="ABCDE"
            defaultValue={params.get('join') || params.get('tv') || ''}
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
          <fieldset>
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
          <div className="round-line">
            <label htmlFor="rounds">Rounds</label>
            <div className="stepper">
              <button
                type="button"
                aria-label="Fewer rounds"
                disabled={rounds === 1}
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
                disabled={rounds === 10}
                onClick={() => setRounds((n) => n + 1)}
              >
                <Plus />
              </button>
            </div>
          </div>
        </>
      )}
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
      <button className="btn primary" type="submit" disabled={busy}>
        {busy
          ? 'Connecting…'
          : local
            ? 'Start game'
            : watch
              ? 'Watch game'
              : joining
                ? 'Join game'
                : 'Create room'}
        <ArrowRight />
      </button>
      {!local && (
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
