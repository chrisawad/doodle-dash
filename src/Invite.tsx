import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { QRCodeCanvas, QRCodeSVG } from 'qrcode.react'
import { CopyLink } from './Setup.tsx'
import { Modal } from './Panels.tsx'
import { replay, setCastInvite, useSession } from './session.ts'
import { MAX_PLAYERS } from './game.ts'

function invitation(code: string) {
  return new URL(import.meta.env.BASE_URL + '?join=' + code + '&invite=1', location.origin).href
}

// Generate the image on the sender. No room URL or token goes to a QR service.
export function CastInvite({ code }: { code: string }) {
  const [container] = useState(() => document.createElement('div'))
  const canvas = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    if (canvas.current) setCastInvite(code, canvas.current.toDataURL())
    return () => setCastInvite('', '')
  }, [code])
  return createPortal(
    <QRCodeCanvas ref={canvas} value={invitation(code)} size={240} marginSize={4} />,
    container,
  )
}

export function TvInvite() {
  const { invite, game } = useSession()
  if (!invite || (game && game.names.length + (game.queue?.length ?? 0) >= MAX_PLAYERS)) return null
  return (
    <aside className="tv-invite">
      <QRCodeSVG value={invitation(invite)} marginSize={4} size={216} title="Scan to join" />
      <strong>Scan to join{game ? ' next game' : ''}</strong>
    </aside>
  )
}

export function Invite({ code, close }: { code: string; close: () => void }) {
  const { game, seat } = useSession()
  const href = invitation(code)
  const full = game && game.names.length + (game.queue?.length ?? 0) >= MAX_PLAYERS
  return (
    <Modal title="Invite players" close={close}>
      <div className="invite-card">
        {full ? (
          <p>All {MAX_PLAYERS} places are taken.</p>
        ) : (
          <>
            <p>{game ? 'Scan to join the next game.' : 'Scan with another phone to join.'}</p>
            <QRCodeSVG value={href} marginSize={4} size={300} title="Scan to join" />
            <strong className="room-code">{code}</strong>
            <CopyLink href={href} label="Copy invite link" />
          </>
        )}
        {!!game?.queue?.length && (
          <>
            <p>
              <b>Waiting</b> · {game.queue.join(', ')}
            </p>
            {seat === 0 && (
              <>
                <p>Starting now resets all scores and rounds for everyone.</p>
                <button
                  className="btn primary"
                  onClick={() => {
                    replay()
                    close()
                  }}
                >
                  Start next game
                </button>
              </>
            )}
          </>
        )}
      </div>
    </Modal>
  )
}
