import { useState, useEffect, useRef, useSyncExternalStore } from 'react'
import { createRoot } from 'react-dom/client'
import {
  Cast,
  CircleHelp,
  Download,
  LogOut,
  Volume2,
  VolumeX,
  X,
  Maximize2,
  Minimize2,
  QrCode,
  Settings,
  RefreshCw,
  RotateCcw,
} from 'lucide-react'
import { Brand, Doodles } from './Art.tsx'
import { Match } from './Match.tsx'
import { hasReplay } from './replay.ts'
import { KidsPreference } from './Kids.tsx'
import { Setup, Waiting, type SetupDraft } from './Setup.tsx'
import { Help, Install, Modal, SettingsPanel, TV, type DrawingSide } from './Panels.tsx'
import { UpdatePrompt } from './UpdatePrompt.tsx'
import { ConnectionHelp } from './ConnectionHelp.tsx'
import { useSession, restore, leave, clearError, retryRoom, reloadRoom, castRestart, resetCast } from './session.ts'
import { Invite, TvInvite, CastInvite } from './Invite.tsx'
import { castActive, onCast } from './cast.ts'
import { registerInstall, isInstalled, promptInstall } from './install.ts'
import { enableAudio, soundOn, toggleAudio } from './sound.ts'
import './style.css'
import './invites.css'
import './kids.css'

const query = new URLSearchParams(location.search)
restore(query)

type Overlay = 'help' | 'tv' | 'exit' | 'install' | 'invite' | 'settings' | null

function savedDrawingSide(): DrawingSide {
  try {
    if (localStorage.getItem('dd-drawing-side') === 'left') return 'left'
  } catch {
    // Preferences still work in memory if storage is unavailable.
  }
  return 'right'
}

function Reconnecting() {
  const { rejoin, seat } = useSession()
  if (!rejoin) return null
  const { code, attempt, phase, canReload, publicLobby } = rejoin
  const busy = phase === 'manual' || phase === 'syncing' || phase === 'relay' || phase === 'matching'
  const active = busy || phase === 'trying'
  const looking = publicLobby
    ? 'Trying your original invite first.'
    : seat === 0
      ? 'Restoring your room so the other players can reconnect.'
      : 'Looking for the host. Keep Doodle Dash open on both devices.'
  const message = {
    matching: 'Looking for another player with the same settings. If no one is waiting, you’ll get a new invite.',
    relay: 'Waiting for both screens to finish verifying the backup connection.',
    paused: rejoin.reason,
    offline: 'Your phone appears offline. Check your connection or try again now.',
    syncing: 'Connected! Catching up on the drawing and scores…',
    waiting: 'No answer yet. We’ll try again automatically.',
    trying: looking,
    manual: looking,
  }[phase]
  const label = { relay: 'Connecting…', manual: 'Retrying…', syncing: 'Syncing…', matching: 'Finding a game…' }
  return (
    <section className="panel center reconnect">
      <h2>{publicLobby ? 'Reopening your public game…' : 'Reconnecting to your room…'}</h2>
      <div className="rejoin-attempt">
        {active && <progress aria-label="Connecting" />}
        {publicLobby ? 'Public game' : `Room ${code}`}{attempt > 0 && ` · Attempt ${attempt}`}
      </div>
      <p id="rejoin-message" role="status">{message}</p>
      <button className="btn primary" aria-describedby="rejoin-message" aria-disabled={busy} onClick={retryRoom}>
        <RefreshCw aria-hidden="true" />
        {busy ? label[phase] : 'Retry now'}
      </button>
      {canReload && (
        <button className="btn" onClick={reloadRoom}>
          <RotateCcw aria-hidden="true" /> Reload &amp; rejoin
        </button>
      )}
      {phase === 'paused' && <ConnectionHelp />}
    </section>
  )
}

function App() {
  const { game, seat, strokes, viewers, status, tvStatus, error, players, code, invite, rejoin } = useSession()
  const setup = useRef<() => SetupDraft>(null)
  const [draft, setDraft] = useState(castRestart?.draft)
  const [mode, select] = useState<SetupDraft['mode']>(
    draft?.mode ?? (query.has('tv') ? 'watch' : query.has('join') ? 'join' : 'local'),
  )
  const [overlay, show] = useState<Overlay>(castRestart && !query.has('tv') ? 'tv' : null)
  const [sound, setSound] = useState(soundOn)
  const [side, setSide] = useState(savedDrawingSide)
  function changeSide(value: DrawingSide) {
    setSide(value)
    try {
      localStorage.setItem('dd-drawing-side', value)
    } catch {
      // Keep the choice for this tab.
    }
  }
  const [installed, setInstalled] = useState(isInstalled)
  const [installing, setInstalling] = useState(false)
  const [full, setFull] = useState(false)
  const heading = useRef<HTMLHeadingElement>(null)
  const casting = useSyncExternalStore(onCast, castActive)
  const active = casting || !!viewers
  const watching = seat === 'tv'
  const inGame = !!game || seat !== null || status === 'reconnecting'
  const reconnecting = status === 'reconnecting'
  const drawing = !reconnecting && (game?.phase === 'drawing' || (watching && hasReplay(game, strokes)))
  const invitation = watching ? invite : typeof seat === 'number' && !rejoin?.publicLobby ? code : ''
  const missing = game?.names.filter((_, i) => players[i] === false) ?? []
  const group = game && game.names.length + (game.queue?.length ?? 0) > 2
  const back = () => {
    leave()
    select('local')
    show(null)
  }
  useEffect(() => {
    registerInstall(() => {
      const installed = isInstalled()
      setInstalled(installed)
      if (installed) show(current => current === 'install' ? null : current)
    })
    const update = () => setFull(!!document.fullscreenElement)
    document.addEventListener('fullscreenchange', update)
    return () => document.removeEventListener('fullscreenchange', update)
  }, [])
  useEffect(() => {
    if (inGame) setDraft(undefined)
    if (inGame || mode === 'join' || mode === 'watch') heading.current?.focus()
    window.scrollTo(0, 0)
  }, [game?.phase, seat, mode === 'join', mode === 'watch'])
  useEffect(() => {
    if (!invitation && overlay === 'invite') show(null)
  }, [invitation, overlay])
  const close = () => show(null)
  return (
    <div
      data-drawing-side={watching ? undefined : side}
      className={
        'app' + (inGame ? ' playing' : '') + (drawing ? ' drawing' : '') + (watching ? ' tv-mode' : '')
      }
      onPointerDownCapture={enableAudio}
      onKeyDownCapture={enableAudio}
    >
      <Doodles />
      <header className={'utility' + (invitation ? ' with-qr' : '')}>
        {inGame ? (
          <button
            type="button"
            className="top-btn"
            aria-label={watching ? 'Leave TV' : 'Leave game'}
            onClick={() => (watching || !game || game.phase === 'finished' || group ? back() : show('exit'))}
          >
            <LogOut />
            <span>Leave</span>
          </button>
        ) : null}
        {!watching && (
          <button
            type="button"
            className={'top-btn cast' + (active ? ' active' : '')}
            onClick={() => show('tv')}
            aria-label={active ? 'TV connected' : 'Cast to TV'}
          >
            <Cast />
            <span>{active ? 'TV connected' : 'Cast to TV'}</span>
          </button>
        )}
        {!installed && !inGame && (
          <button
            type="button"
            className="top-btn install"
            aria-label="Install app"
            disabled={installing}
            onClick={async () => {
              setInstalling(true)
              try {
                if (!(await promptInstall()) && !isInstalled()) show('install')
              } finally {
                setInstalling(false)
              }
            }}
          >
            <Download />
            <span>Install</span>
          </button>
        )}
        {invitation && (
          <button
            type="button"
            className="top-btn qr-button"
            onClick={() => show('invite')}
            aria-label="Show QR code"
            aria-haspopup="dialog"
          >
            <QrCode />
            <span>QR</span>
          </button>
        )}
        <div className="tools">
          {watching && document.fullscreenEnabled && (
            <button
              type="button"
              className="top-btn round"
              aria-label={full ? 'Exit full screen' : 'Full screen'}
              onClick={() =>
                full ? document.exitFullscreen() : document.documentElement.requestFullscreen()
              }
            >
              {full ? <Minimize2 /> : <Maximize2 />}
            </button>
          )}
          <button
            type="button"
            className="top-btn round"
            aria-label={sound ? 'Mute sound' : 'Turn sound on'}
            aria-pressed={sound}
            onClick={() => setSound(toggleAudio())}
          >
            {sound ? <Volume2 /> : <VolumeX />}
          </button>
          {!watching && (
            <button
              type="button"
              className="top-btn round"
              onClick={() => show('settings')}
              aria-label="Settings"
              aria-haspopup="dialog"
              title="Settings"
            >
              <Settings />
            </button>
          )}
          {!watching && (
            <button type="button" className="top-btn" onClick={() => show('help')} aria-label="Scoring &amp; rules · How to play">
              <CircleHelp />
              <span>Scoring &amp; rules</span>
            </button>
          )}
        </div>
      </header>
      <main className={overlay === 'invite' && invitation ? 'sharing-invite' : undefined}>
        <h1 ref={heading} tabIndex={-1}>
          <Brand />
          <span className="sr">{game ? ' ' + game.phase : ''}</span>
        </h1>
        {reconnecting && <Reconnecting />}
        {game && typeof seat === 'number' && status === 'connected' && missing.length > 0 && (
          <p className="notice" role="status">
            Waiting for {missing.join(', ')} to reconnect…
          </p>
        )}
        {tvStatus === 'reconnecting' && (
          <p className="notice" role="status">
            Reconnecting to TV…
          </p>
        )}
        {error && inGame && (
          <p className="notice" role="alert">
            {error}
            <button className="close" aria-label="Dismiss" onClick={clearError}>
              <X />
            </button>
          </p>
        )}
        {reconnecting ? null : game ? (
          <Match game={game} exit={back} />
        ) : watching ? (
          <section className="panel center">
            <h2>Ready to watch</h2>
            <p>Waiting for the players…</p>
          </section>
        ) : seat === 0 ? (
          <Waiting showInvite={() => show('invite')} />
        ) : (
          <Setup
            ref={setup}
            initial={draft}
            mode={mode}
            onMode={(next) => {
              if (next === 'local' || next === 'create') history.replaceState({}, '', location.pathname)
              select(next)
            }}
          />
        )}
        {watching && !drawing && game?.phase !== 'result' && <TvInvite />}
        {casting && typeof seat === 'number' && invitation && <CastInvite code={invitation} />}
        <UpdatePrompt
          enabled={
            !inGame &&
            status === 'idle' &&
            !active &&
            mode !== 'watch' &&
            tvStatus !== 'connecting' &&
            tvStatus !== 'reconnecting' &&
            !overlay &&
            !installing
          }
        />
      </main>
      {overlay === 'invite' && invitation && <Invite code={invitation} close={close} />}
      {overlay === 'tv' && (
        <TV
          reset={() => resetCast(setup.current?.())}
          close={close}
          watch={() => {
            close()
            select('watch')
            history.replaceState({}, '', import.meta.env.BASE_URL + '?tv')
          }}
        />
      )}
      {overlay === 'help' && <Help close={close} />}
      {overlay === 'settings' && <SettingsPanel side={side} change={changeSide} close={close} />}
      {overlay === 'install' && <Install close={close} />}
      {overlay === 'exit' && (
        <Modal title="Leave this game?" close={close}>
          <p>{game?.fun ? 'This will end your drawing session.' : 'This will end the game for both players and clear the scores.'}</p>
          <button className="btn primary" onClick={close}>
            Keep playing
          </button>
          <button className="text-action" onClick={back}>
            Leave game
          </button>
        </Modal>
      )}
    </div>
  )
}

createRoot(document.getElementById('root')!).render(
  <KidsPreference>
    <App />
  </KidsPreference>,
)
