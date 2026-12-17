// Chromium offers this one-shot prompt. Other browsers use the install
// instructions in the app and the same web app manifest.
interface InstallPrompt extends Event {
  prompt(): Promise<void>
}

interface InstallNavigator extends Navigator {
  standalone?: boolean
  getInstalledRelatedApps?: () => Promise<{ platform: string; url?: string; id?: string }[]>
}

let pending: InstallPrompt | undefined
let installed = false
let revision = 0
let notify: (() => void) | undefined

export function isInstalled(): boolean {
  if (typeof window === 'undefined') return false
  return (
    installed ||
    window.matchMedia('(display-mode: standalone)').matches ||
    (navigator as InstallNavigator).standalone === true
  )
}

function capturePrompt(event: Event) {
  event.preventDefault()
  revision++
  installed = false
  pending = event as InstallPrompt
  notify?.()
}

function markInstalled() {
  revision++
  pending = undefined
  installed = true
  notify?.()
}

// A normal browser tab may be visiting an already installed game. Wait for
// the manifest to load and ignore answers superseded by native install events.
async function checkInstalled() {
  const nav = navigator as InstallNavigator
  if (!nav.getInstalledRelatedApps || document.readyState !== 'complete' || document.hidden) return
  const check = ++revision
  try {
    const apps = await nav.getInstalledRelatedApps()
    if (revision !== check) return
    const id = new URL(import.meta.env.BASE_URL, location.origin).href
    const manifest = new URL('manifest.webmanifest', id).href
    if (apps.some(app => app.platform === 'webapp' && (app.id === id || app.url === manifest))) {
      markInstalled()
    }
  } catch {
    // Keep the browser's install offer or the manual instructions available.
  }
}

export function registerInstall(onAvailable: () => void): void {
  if (typeof window === 'undefined') return
  notify = onAvailable
  window.addEventListener('beforeinstallprompt', capturePrompt)
  window.addEventListener('appinstalled', markInstalled)
  document.addEventListener('visibilitychange', checkInstalled)
  if (document.readyState === 'complete') void checkInstalled()
  else window.addEventListener('load', checkInstalled, { once: true })
  if (pending || installed) notify()
}

/** Call directly from the install button so the browser sees a user gesture. */
export async function promptInstall(): Promise<boolean> {
  if (!pending || isInstalled()) return false
  const prompt = pending
  pending = undefined
  try {
    await prompt.prompt()
    return true
  } catch {
    return false
  }
}
