import { createRoot } from 'react-dom/client'
import { ChevronDown } from 'lucide-react'

export function ConnectionHelp() {
  if (!/Android/i.test(navigator.userAgent)) return null
  return (
    <details className="connection-help">
      <summary>
        Trouble connecting? <ChevronDown aria-hidden="true" />
      </summary>
      <div>
        <p>On the same Wi-Fi? If you use Chrome on Android 17 or later, check this phone’s settings.</p>
        <p><strong>Settings → Apps → Chrome → Permissions → Nearby devices → Allow</strong></p>
        <p>Return to Doodle Dash and try again.</p>
      </div>
    </details>
  )
}

// The verification dialog lives outside the React app.
export function mountConnectionHelp(dialog: HTMLDialogElement) {
  const container = document.createElement('footer')
  dialog.append(container)
  const root = createRoot(container)
  root.render(<ConnectionHelp />)
  return () => root.unmount()
}
