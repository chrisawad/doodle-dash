import { RelayCanceled } from '@chrisawad/multiplayer/feedback'
import { loadTurnstile } from '@chrisawad/multiplayer/turnstile'
import { mountConnectionHelp } from './ConnectionHelp.tsx'

// Keep Doodle Dash’s responsive dialog. The package loads the widget and
// serializes checks for devices joining at the same time.
export async function verifyRelayPlayer(sitekey: string, binding: string, signal: AbortSignal): Promise<string> {
  signal.throwIfAborted()
  if (!sitekey) throw new Error('Player verification unavailable.')
  const dialog = document.createElement('dialog')
  dialog.className = 'panel modal relay-check'
  dialog.setAttribute('aria-labelledby', 'relay-verification-title')
  dialog.innerHTML =
    '<h1 id="relay-verification-title">Verify to connect</h1><p>These devices need a backup connection. Complete the check on both screens to join the game.</p><div></div><form method="dialog"><button class="btn" type="submit">Cancel</button></form>'
  const unmountHelp = mountConnectionHelp(dialog)
  const events = new AbortController()
  let api: Awaited<ReturnType<typeof loadTurnstile>> | undefined
  let widget: string | undefined
  try {
    document.body.append(dialog)
    dialog.showModal()
    return await new Promise<string>((resolve, reject) => {
      const fail = () => reject(new Error('Player verification did not finish.'))
      dialog.addEventListener('close', () => reject(new RelayCanceled()), { signal: events.signal })
      signal.addEventListener('abort', fail, { signal: events.signal })
      void loadTurnstile()
        .then((loaded) => {
          if (events.signal.aborted || signal.aborted || !dialog.open) return
          api = loaded
          const container = dialog.querySelector('div')!
          widget = api.render(container, {
            sitekey,
            action: 'game_relay',
            cData: binding,
            size: container.clientWidth < 300 ? 'compact' : 'flexible',
            callback: resolve,
            'error-callback': fail,
            'expired-callback': fail,
            'timeout-callback': fail,
          })
        })
        .catch(fail)
    })
  } finally {
    events.abort()
    try {
      if (widget !== undefined) api?.remove(widget)
    } finally {
      unmountHelp()
      dialog.close()
      dialog.remove()
    }
  }
}
