import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react'
import { Cast, Check, Download, ExternalLink, Music, PencilLine, RotateCcw, X, Tv, ArrowRight } from 'lucide-react'
import { castActive, castScreen, customReceiver, loadCast, onCast, stopCast } from './cast.ts'
import { castRestart, changeReplaySpeed, connect, stopMirror, useSession } from './session.ts'
import { REPLAY_SPEEDS } from './replay.ts'
import { changeMusic, musicOn } from './sound.ts'
import { CopyLink } from './Setup.tsx'

export function Modal({ title, close, children }: { title: string; close: () => void; children: ReactNode }) {
  const modal = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const element = modal.current!
    element.showModal()
    return () => element.close()
  }, [])
  return (
    <dialog
      ref={modal}
      aria-labelledby="dialog-title"
      className="panel modal"
      onClose={close}
      {...{ closedby: 'any' }}
    >
      <div className="modal-head">
        <h1 id="dialog-title">{title}</h1>
        <form method="dialog">
          <button aria-label="Close" className="close" autoFocus>
            <X />
          </button>
        </form>
      </div>
      {children}
    </dialog>
  )
}

export type DrawingSide = 'left' | 'right'

export function SettingsPanel({ side, change, close }: {
  side: DrawingSide
  change: (value: DrawingSide) => void
  close: () => void
}) {
  const { replaySpeed } = useSession()
  const [music, setMusic] = useState(musicOn)
  return (
    <Modal title="Settings" close={close}>
      <div className="settings-grid">
        <label className="mode-switch music-choice" htmlFor="music">
          <Music aria-hidden="true" />
          <span>Background music</span>
          <input
            type="checkbox"
            {...{ switch: '' }}
            role="switch"
            id="music"
            checked={music}
            onChange={event => {
              changeMusic(event.target.checked)
              setMusic(event.target.checked)
            }}
          />
        </label>
        <fieldset className="side-choice">
          <legend>Drawing pane in landscape</legend>
          <div className="options">
            {(['left', 'right'] as const).map((value) => (
              <div key={value}>
                <input
                  className="sr"
                  type="radio"
                  id={'side-' + value}
                  name="drawing-side"
                  value={value}
                  checked={side === value}
                  onChange={() => change(value)}
                />
                <label htmlFor={'side-' + value}>
                  <span className={'side-preview ' + value} aria-hidden="true">
                    <PencilLine />
                  </span>
                  <span>{value === 'left' ? 'Left' : 'Right'}{side === value && <Check aria-hidden="true" />}</span>
                </label>
              </div>
            ))}
          </div>
        </fieldset>
        <fieldset className="replay-choice">
          <legend>Replay speed</legend>
          <div className="options">
            {REPLAY_SPEEDS.map((speed) => (
              <div key={speed}>
                <input
                  className="sr"
                  type="radio"
                  id={'replay-' + speed}
                  name="replay-speed"
                  value={speed}
                  checked={speed === replaySpeed}
                  onChange={() => changeReplaySpeed(speed)}
                />
                <label htmlFor={'replay-' + speed}>
                  {speed}×
                  {speed === replaySpeed && <Check aria-hidden="true" />}
                </label>
              </div>
            ))}
          </div>
          <p className="replay-example" role="status">
            60s drawing <ArrowRight aria-hidden="true" /> <strong>{60 / replaySpeed}s replay</strong>
          </p>
          <p className="replay-scope">Applies to this device and its TV.</p>
        </fieldset>
      </div>
    </Modal>
  )
}

export function Help({ close }: { close: () => void }) {
  return (
    <Modal title="How scoring works" close={close}>
      <dl className="points-guide">
        <div><dt>Artist</dt><dd>50 pts</dd></div>
        <div><dt>Guesser</dt><dd>100 pts + bonus</dd></div>
      </dl>
      <p>When someone guesses correctly, both players score. If time runs out, nobody scores.</p>
      <div className="tip">
        <b>Speed bonus</b>
        <p>The guesser earns one extra point per second left in the first minute. On shorter turns, only the time on the clock counts.</p>
        <b>On a 90-second turn</b>
        <p>Guess after 10 seconds and earn 150 points. Guess after 70 seconds and earn 100.</p>
      </div>
      <p>Highest score wins! Choose <b>Just for fun</b> to play without scores.</p>
      <h2 className="tv-heading">How to play</h2>
      <ol className="help">
        <li>
          <b>Pick a mode.</b> Pass one phone between you, invite friends to a private room, or choose Public
          to find someone with the same difficulty, rounds and timer. If nobody matches, your game opens automatically.
        </li>
        <li>
          <b>Just for fun.</b> In Pass &amp; play, hand the phone to anyone. Guess out loud, then tap
          “Guessed it!” or “Reveal word”. Play as long as you like. The timer is optional.
        </li>
        <li>
          <b>Add players.</b> Tap QR to invite up to eight people. New arrivals watch until the next game. The
          host can start it early from QR. Everyone starts over with zero points.
        </li>
        <li>
          <b>Kids mode</b> adds pictures and speech on this device. Tap a picture icon for a clue or a
          speaker to hear the word. Use headphones to keep words secret.
        </li>
        <li>
          <b>Choose in secret.</b> Pick one of three words. In scored games, each player draws once per
          round. Set the timer in seconds before you start.
        </li>
        <li>
          <b>Draw a clue.</b> Use pictures, no letters or numbers. Share the drawing on TV or show your phone
          with the word hidden.
        </li>
        <li>
          <b>Beat the clock.</b> Say your guess out loud and have the artist tap “Guessed it!” Or type the
          answer on your own phone.
        </li>
      </ol>
    </Modal>
  )
}
export function Install({ close }: { close: () => void }) {
  return (
    <Modal title="Install app" close={close}>
      <p>Keep Doodle Dash on your home screen. Pass &amp; play works offline after the first visit.</p>
      <p>
        <b>Android or desktop</b>
        <br />
        Open the browser menu and choose <strong>Install app</strong> or <strong>Add to Home screen</strong>.
      </p>
      <p>
        <b>iPhone or iPad</b>
        <br />
        In Safari, tap Share, then <strong>Add to Home Screen</strong>.
      </p>
      <div className="tip">
        <Download size={20} />
        {window.isSecureContext
          ? 'If you opened the game inside another app, open the link in your browser first.'
          : 'Open the game’s HTTPS link in your browser to install it.'}
      </div>
    </Modal>
  )
}
export function TV({ close, watch, reset }: { close: () => void; watch: () => void; reset: () => string }) {
  const { tvCode, tvStatus, viewers, error, game, seat } = useSession()
  const [canCast, ready] = useState<boolean>()
  const [pending, setPending] = useState(false)
  const [issue, show] = useState('')
  const [tries, setTries] = useState(0)
  const [resetError, setResetError] = useState('')
  const picker = useRef<AbortController | null>(null)
  const active = useSyncExternalStore(onCast, castActive)
  const href = new URL(import.meta.env.BASE_URL + '?tv=' + tvCode, location.origin).href
  const staticSite = import.meta.env.VITE_STATIC === 'true'
  const canStream =
    customReceiver || (!staticSite && !['localhost', '127.0.0.1', '[::1]'].includes(location.hostname))
  useEffect(() => {
    connect({ type: 'mirror' })
    if (canStream) void loadCast(!!castRestart).then(ready)
    return () => picker.current?.abort()
  }, [canStream])
  async function chooseTV() {
    const request = new AbortController()
    picker.current = request
    show('')
    setResetError('')
    setTries((n) => n + 1)
    setPending(true)
    // Keep a slow native picker usable. Only offer a manual way out.
    const timer = window.setTimeout(() => {
      if (!request.signal.aborted) show('Waiting for your TV. If the list didn’t open, reset Cast.')
    }, 6000)
    try {
      await castScreen(tvCode, request.signal)
      if (!request.signal.aborted && castActive()) close()
    } catch (err) {
      if (!request.signal.aborted) show((err as Error).message)
    } finally {
      clearTimeout(timer)
      setPending(false)
    }
  }
  const recovery = !!issue && !active

  return (
    <Modal title="Cast to TV" close={close}>
      {recovery ? (
        <p role={pending && !resetError ? 'status' : 'alert'} className={pending && !resetError ? 'minor' : 'error'}>
          {tries > 1 && !resetError && 'Attempt ' + tries + '. '}
          {resetError || issue}
        </p>
      ) : (
        <p>
          The TV shows the drawing{!game?.fun && ', timer and scores'}. In a room, it also shows a QR invite. Your word stays
          hidden until the turn ends.
        </p>
      )}
      {active ? (
        <button className="btn primary" onClick={stopCast}>
          <Cast />
          Stop casting
        </button>
      ) : canStream && canCast !== false ? (
        <div className={recovery ? 'cast-actions' : undefined}>
          <button
            className={recovery ? 'btn cast-retry' : 'btn primary'}
            disabled={(!customReceiver && !tvCode) || pending || !canCast}
            onClick={chooseTV}
          >
            <Cast />
            {pending ? 'Connecting…' : recovery ? 'Try again' : canCast ? 'Choose Chromecast' : 'Checking for Cast…'}
          </button>
          {recovery && (
            <button className="btn" aria-describedby={resetError ? undefined : 'cast-reset-hint'}
              onClick={() => setResetError(reset())}>
              <RotateCcw aria-hidden="true" /> Reset Cast
            </button>
          )}
        </div>
      ) : (
        <div className="tip">
          {canStream
            ? 'Use Chrome on Android or desktop for Chromecast.'
            : 'Open the TV view in desktop Chrome and choose Cast from its menu. Cast only the TV tab to keep your word private.'}
        </div>
      )}
      {recovery && !resetError ? (
        <p className="minor" id="cast-reset-hint">
          {game || seat !== null ? 'Reset reloads the app and keeps your game.' : 'Reset reloads the app and keeps your settings.'}
        </p>
      ) : canCast && !active && !recovery && <p className="minor">Use the same Wi-Fi as the TV.</p>}
      {!recovery && error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
      <h2 className="tv-heading">
        <Tv /> Browser TV view
      </h2>
      {tvCode ? (
        <>
          <p>Open this link on a second screen, or select “Watch on TV” in this game and enter the code.</p>
          <strong className="room-code">{tvCode}</strong>
          <div className="tv-links">
            <a className="btn quiet" target="_blank" rel="noopener" href={href}>
              <ExternalLink />
              Open TV view
            </a>
            <CopyLink href={href} />
          </div>
          {viewers > 0 && (
            <p role="status">
              {viewers} screen{viewers > 1 ? 's' : ''} connected
            </p>
          )}
        </>
      ) : tvStatus === 'idle' ? (
        <button className="text-action" onClick={() => connect({ type: 'mirror' })}>
          Retry connection
        </button>
      ) : (
        <p role="status">Connecting…</p>
      )}
      {!game && seat === null && (
        <button
          className="text-action"
          onClick={() => {
            stopCast()
            stopMirror()
            watch()
          }}
        >
          Watch on TV
          <ArrowRight />
        </button>
      )}
      {tvCode && (viewers > 0 || active) && (
        <button
          className="text-action"
          onClick={() => {
            stopCast()
            stopMirror()
            close()
          }}
        >
          Disconnect TV
        </button>
      )}
    </Modal>
  )
}
