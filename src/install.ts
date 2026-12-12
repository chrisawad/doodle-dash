// Chromium offers this one-shot prompt. Other browsers use the install
// instructions in the app and the same web app manifest.
interface InstallPrompt extends Event {
  prompt(): Promise<void>
}

let pending: InstallPrompt | undefined
let installed = false
let notify: (() => void) | undefined

export function isInstalled(): boolean {
  if (typeof window === 'undefined') return false
  return (
    installed ||
    window.matchMedia('(display-mode: standalone)').matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  )
}

function capturePrompt(event: Event) {
  event.preventDefault()
  pending = event as InstallPrompt
  notify?.()
}

function markInstalled() {
  pending = undefined
  installed = true
  notify?.()
}

export function registerInstall(onAvailable: () => void): void {
  if (typeof window === 'undefined') return
  notify = onAvailable
  window.addEventListener('beforeinstallprompt', capturePrompt)
  window.addEventListener('appinstalled', markInstalled)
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
