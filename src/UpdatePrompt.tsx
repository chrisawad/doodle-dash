import { useEffect, useState } from 'react'
import { RefreshCw } from 'lucide-react'
import { Modal } from './Panels.tsx'

// Vite registers the worker after load. Observe that registration, including
// updates that were already downloaded while another tab was open.
function watchUpdates(offer: (worker: ServiceWorker) => void) {
  if (!('serviceWorker' in navigator)) return
  const sw = navigator.serviceWorker
  const scope = new URL(import.meta.env.BASE_URL, location.origin).href
  let previous = sw.controller
  let disposed = false
  let registration: ServiceWorkerRegistration
  let installing: ServiceWorker | null
  let interval: number | undefined
  let lastCheck = 0

  function inspect() {
    installing?.removeEventListener('statechange', inspect)
    installing = registration.installing
    installing?.addEventListener('statechange', inspect)
    if (registration.active && registration.waiting) offer(registration.waiting)
  }
  function changed() {
    // Ignore first installation. Another tab may update the controller, but
    // each tab decides independently when it is safe to reload its own page.
    if (sw.controller && previous?.scriptURL === sw.controller.scriptURL && previous !== sw.controller) {
      offer(sw.controller)
    }
    previous = sw.controller
  }
  function check() {
    if (document.hidden || !navigator.onLine || Date.now() - lastCheck < 60_000) return
    inspect()
    if (installing || registration.waiting) return
    lastCheck = Date.now()
    void registration.update().catch(() => {
      lastCheck = 0 // Offline or unreachable. Retry on the next visit or reconnect.
    })
  }

  void sw.ready.then((ready) => {
    if (disposed || ready.scope !== scope) return
    registration = ready
    registration.addEventListener('updatefound', inspect)
    sw.addEventListener('controllerchange', changed)
    document.addEventListener('visibilitychange', check)
    window.addEventListener('online', check)
    interval = window.setInterval(check, 30 * 60_000)
    inspect()
    if (previous) check()
    changed()
  })
  return () => {
    disposed = true
    clearInterval(interval)
    installing?.removeEventListener('statechange', inspect)
    registration?.removeEventListener('updatefound', inspect)
    sw.removeEventListener('controllerchange', changed)
    document.removeEventListener('visibilitychange', check)
    window.removeEventListener('online', check)
  }
}

export function UpdatePrompt({ enabled }: { enabled: boolean }) {
  const [update, offer] = useState<ServiceWorker>()
  const [later, defer] = useState<ServiceWorker>()
  const [applying, apply] = useState(false)
  const [failed, fail] = useState(false)
  useEffect(() => watchUpdates(offer), [])
  useEffect(() => {
    if (!applying || !update) return
    if (!enabled) return apply(false)
    const sw = navigator.serviceWorker
    const reload = () => location.reload()
    if (sw.controller === update) return reload()
    const problem = () => {
      fail(true)
      apply(false)
    }
    sw.addEventListener('controllerchange', reload, { once: true })
    const timer = window.setTimeout(problem, 10_000)
    try {
      update.postMessage({ type: 'SKIP_WAITING' })
    } catch {
      problem()
    }
    return () => {
      clearTimeout(timer)
      sw.removeEventListener('controllerchange', reload)
    }
  }, [applying, enabled, update])

  if (!enabled || !update) return null
  const accept = () => {
    fail(false)
    defer(undefined)
    apply(true)
  }
  const dismiss = () => {
    apply(false)
    defer(update)
  }
  if (later === update) {
    return (
      <button type="button" className="text-action install" onClick={accept}>
        <RefreshCw aria-hidden="true" /> Update now
      </button>
    )
  }
  return (
    <Modal title="Update available" close={dismiss}>
      <p>A new version of Doodle Dash is ready. The game will reload when you update.</p>
      {failed && <p role="alert">Couldn’t finish updating. Try again or reopen Doodle Dash.</p>}
      <button className="btn primary" type="button" onClick={accept} disabled={applying}>
        <RefreshCw aria-hidden="true" /> {applying ? 'Updating…' : 'Update now'}
      </button>
      <form method="dialog">
        <button className="text-action" disabled={applying}>
          Later
        </button>
      </form>
    </Modal>
  )
}
