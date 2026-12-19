import { createContext, memo, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { ArrowRight, Image, Volume2, VolumeX } from 'lucide-react'
import { Modal } from './Panels.tsx'
import { act } from './session.ts'
import { soundOn, speechActive } from './sound.ts'
import { words } from './words.ts'
import { pictureFor } from './pictures/index.ts'

// Never read arbitrary room input aloud.
const prompts = new Set(Object.values(words).flat())

const Kids = createContext<{ enabled: boolean; change: (enabled: boolean) => void }>(null!)
export const useKids = () => useContext(Kids).enabled

// Like sound, this preference belongs to this device, never to the room or deck.
export function KidsPreference({ children }: { children: ReactNode }) {
  const [enabled, set] = useState(() => {
    try {
      return localStorage.getItem('dd-kids') !== 'off'
    } catch {
      return true
    }
  })
  function change(on: boolean) {
    set(on)
    try {
      localStorage.setItem('dd-kids', on ? 'on' : 'off')
    } catch {
      // The switch still works for this session when storage is unavailable.
    }
  }
  return <Kids.Provider value={{ enabled, change }}>{children}</Kids.Provider>
}

export function KidsSwitch() {
  const { enabled, change } = useContext(Kids)
  return (
    <label className="mode-switch" htmlFor="kids">
      <span className="mode-icon" aria-hidden="true">
        🐼
      </span>
      <span>
        Kids mode
        <small id="kids-hint">Speech and pictures on this device</small>
      </span>
      <input
        type="checkbox"
        {...{ switch: '' }}
        role="switch"
        id="kids"
        aria-label="Kids mode"
        aria-describedby="kids-hint"
        checked={enabled}
        onChange={(event) => change(event.target.checked)}
      />
    </label>
  )
}

const LocalPicture = memo(function LocalPicture({ word }: { word: string }) {
  const [view, setView] = useState<'hidden' | 'open' | 'seen'>('hidden')
  const picture = view === 'hidden' ? undefined : pictureFor(word)
  return (
    <>
      <button
        className="btn see-word"
        type="button"
        aria-label={'See ' + word}
        aria-haspopup="dialog"
        onClick={() => setView('open')}
      >
        {picture ? <img className="thumbnail" src={picture} alt="" /> : <Image aria-hidden="true" />}
      </button>
      {view === 'open' && (
        <Modal title={word} close={() => setView('seen')}>
          <img className="word-picture" src={picture} alt={word} />
        </Modal>
      )}
    </>
  )
})

export function useWordHelp(enabled: boolean) {
  const [speaking, setSpeaking] = useState('')
  const [problem, setProblem] = useState('')
  const current = useRef<SpeechSynthesisUtterance | null>(null)
  const supported = enabled && !!window.speechSynthesis && !!window.SpeechSynthesisUtterance
  const audible = supported && soundOn()

  const stop = useCallback(() => {
    if (!current.current) return
    current.current = null
    speechActive(false)
    setSpeaking('')
    window.speechSynthesis.cancel()
  }, [])

  useEffect(() => {
    if (!audible) return
    // Some phones populate the voice list asynchronously after the first call.
    try {
      window.speechSynthesis.getVoices()
    } catch {
      // A later tap can retry if the device is still initializing speech.
    }
    const onFocus = (event: FocusEvent) => {
      if (event.target instanceof Element && event.target.closest('dialog')) stop()
    }
    window.addEventListener('pagehide', stop)
    document.addEventListener('visibilitychange', stop)
    document.addEventListener('focusin', onFocus)
    return () => {
      stop()
      window.removeEventListener('pagehide', stop)
      document.removeEventListener('visibilitychange', stop)
      document.removeEventListener('focusin', onFocus)
    }
  }, [audible, stop])

  function speak(word: string) {
    if (!audible || !prompts.has(word)) return
    stop()
    setProblem('')
    const unavailable = 'Couldn’t play that word. Check the English voice on this device.'
    try {
      const synth = window.speechSynthesis
      const line = new SpeechSynthesisUtterance(word)
      const voices = synth.getVoices().filter((v) => v.localService && /^en(?:[-_]|$)/i.test(v.lang))
      const voice = voices.find((v) => v.default) ?? voices[0]
      if (voice) line.voice = voice
      line.lang = voice?.lang || 'en-US'
      line.rate = 0.85
      current.current = line
      speechActive(true)
      setSpeaking(word)
      line.onend = line.onerror = (event: Event) => {
        if (current.current !== line) return
        current.current = null
        speechActive(false)
        setSpeaking('')
        if (event.type === 'error') setProblem(unavailable)
      }
      synth.speak(line)
    } catch {
      current.current = null
      speechActive(false)
      setSpeaking('')
      setProblem(unavailable)
    }
  }
  function controls(word: string) {
    if (!enabled || !prompts.has(word)) return null
    return (
      <>
        <button
          className={'btn speak-word' + (speaking === word ? ' speaking' : '')}
          aria-label={'Hear ' + word}
          type="button"
          disabled={!audible}
          onClick={() => speak(word)}
        >
          {audible ? <Volume2 aria-hidden="true" /> : <VolumeX aria-hidden="true" />}
        </button>
        <LocalPicture key={word} word={word} />
      </>
    )
  }
  return { controls, stop, supported, audible, problem }
}

export function KidsChoices({ choices }: { choices: string[] }) {
  const { controls, stop, supported, audible, problem } = useWordHelp(true)
  function pick(i: number) {
    stop()
    act({ type: 'pick', index: i })
  }
  return (
    <>
      <p role="status">
        {!supported
          ? 'This browser can’t read words aloud.'
          : !audible
            ? 'Turn sound on to hear the words.'
            : problem || 'Use headphones to listen in secret.'}{' '}
        Try reading first. Tap the picture icon for a clue.
      </p>
      <div className="choices kids-choices">
        {choices.map((word, i) => (
          <div className="kid-choice" key={word}>
            <button type="button" className="btn pick-word" onClick={() => pick(i)}>
              <span className="word-label">{word}</span>
              <ArrowRight aria-hidden="true" />
            </button>
            {controls(word)}
          </div>
        ))}
      </div>
    </>
  )
}
