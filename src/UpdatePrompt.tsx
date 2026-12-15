import { useEffect, useState } from 'react'
import { RefreshCw } from 'lucide-react'
import { Modal } from './Panels.tsx'

const base = import.meta.env.BASE_URL
const scope = new URL(base, location.origin).href
const current = document.documentElement.dataset.build

// A 200 response with an empty sw.js is a legal worker, but it cannot
// activate on request or serve a game. Never offer one as an update.
function version(worker: ServiceWorker) {
  return new Promise<string | undefined>((resolve) => {
    const { port1, port2 } = new MessageChannel()
    const timer = window.setTimeout(() => finish(), 3000)
    function finish(value?: string) {
      clearTimeout(timer)
      port1.close()
      resolve(value)
    }
    port1.onmessage = ({ data }) => finish(typeof data === 'string' ? data : undefined)
    try {
      worker.postMessage({ type: 'DD_VERSION' }, [port2])
    } catch {
      finish()
    }
  })
}

function watchUpdates(offer: (version: string | undefined) => void) {
  if (!current || !('serviceWorker' in navigator)) return
  const sw = navigator.serviceWorker
  const initial = sw.controller
  let attemptedRecovery = false
  let disposed = false
  let registration: ServiceWorkerRegistration | undefined
  let installing: ServiceWorker | null = null
  let retry: number | undefined
  let failures = 0
  let lastCheck = 0

  function retrySoon() {
    if (disposed || retry || failures >= 2) return
    retry = window.setTimeout(() => {
      retry = undefined
      void check(true)
    }, ++failures * 5000)
  }

  async function inspect() {
    if (disposed || !registration) return
    installing?.removeEventListener('statechange', inspect)
    if (installing?.state === 'redundant') retrySoon()
    installing = registration.installing
    installing?.addEventListener('statechange', inspect)
    const worker = registration.waiting ?? registration.active
    if (!worker || installing) return
    const build = await version(worker)
    if (disposed || registration.installing || worker !== (registration.waiting ?? registration.active)) return
    if (!build) {
      offer(undefined)
      // An empty worker can take over when the last tab closes. Replace
      // it at the same scope using a different path through the host's cache.
      if (!attemptedRecovery && navigator.onLine && worker.scriptURL === scope + 'sw.js') {
        attemptedRecovery = true
        try {
          await sw.register(base + 'sw-recovery.js', { scope, updateViaCache: 'none' })
        } catch {
          retrySoon()
        }
      } else retrySoon()
      return
    }
    // A recovery link can be newer than the original controller on this phone.
    if (worker === initial && registration.active === worker) return
    // A fresh website visit or a recovery link can already have the new
    // document. Finish installing that same version without a second reload.
    if (build === current && worker === registration.waiting) {
      worker.postMessage({ type: 'SKIP_WAITING' })
    }
    offer(build === current ? undefined : build)
  }

  async function check(force = false) {
    if (disposed || document.hidden || (!force && Date.now() - lastCheck < 60_000)) return
    lastCheck = Date.now()
    try {
      if (!registration) {
        const existing = await sw.getRegistration(scope)
        const ready = existing?.scope === scope && existing.active
          ? existing
          : await sw.register(base + 'sw.js', { scope, updateViaCache: 'none' })
        if (disposed || ready.scope !== scope) return
        registration = ready
        registration.addEventListener('updatefound', inspect)
      }
      void inspect()
      if (navigator.onLine && !registration.installing && (force || !registration.waiting)) {
        await registration.update()
      }
    } catch {
      // Keep playing from the current document if storage or the network fails.
      retrySoon()
    }
  }
  const wake = () => void check()
  const online = () => void check(true)
  sw.addEventListener('controllerchange', inspect)
  document.addEventListener('visibilitychange', wake)
  window.addEventListener('online', online)
  const interval = window.setInterval(wake, 30 * 60_000)
  wake()
  return () => {
    disposed = true
    clearTimeout(retry)
    clearInterval(interval)
    installing?.removeEventListener('statechange', inspect)
    registration?.removeEventListener('updatefound', inspect)
    sw.removeEventListener('controllerchange', inspect)
    document.removeEventListener('visibilitychange', wake)
    window.removeEventListener('online', online)
  }
}

export function UpdatePrompt({ enabled }: { enabled: boolean }) {
  const [update, offer] = useState<string>()
  const [later, defer] = useState<string>()
  const [applying, apply] = useState(false)
  const [failed, fail] = useState(false)
  useEffect(() => watchUpdates(offer), [])
  useEffect(() => {
    if (!applying) return
    if (!enabled || !update) return apply(false)
    const sw = navigator.serviceWorker
    let done = false
    let worker: ServiceWorker | null = null
    let registration: ServiceWorkerRegistration | undefined
    const problem = () => {
      if (done) return
      done = true
      fail(true)
      apply(false)
      void registration?.update().catch(() => {})
    }
    const activated = () => {
      if (done || !worker) return
      // A suspended Android page can miss controllerchange. Check the
      // worker state too, including activation from another open tab.
      if (worker === sw.controller || (worker === registration?.active && worker.state === 'activated')) {
        done = true
        location.reload()
      }
    }
    async function activate() {
      // A newer deployment can have replaced the worker behind the prompt.
      registration = await sw.getRegistration(scope)
      if (registration?.scope !== scope) return problem()
      const target = registration.waiting ?? registration.active
      if (!target || (await version(target)) !== update) return problem()
      if (done) return
      worker = target
      worker.addEventListener('statechange', activated)
      sw.addEventListener('controllerchange', activated)
      activated()
      if (!done && worker === registration.waiting) worker.postMessage({ type: 'SKIP_WAITING' })
    }
    const timer = window.setTimeout(() => {
      activated()
      problem()
    }, 12_000)
    void activate().catch(problem)
    return () => {
      done = true
      clearTimeout(timer)
      worker?.removeEventListener('statechange', activated)
      sw.removeEventListener('controllerchange', activated)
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
      {failed && (
        <p role="alert">
          The update didn’t respond. You can keep playing or{' '}
          <a href={base + 'play.html' + location.search + location.hash}>open a fresh copy</a> while online.
        </p>
      )}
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
