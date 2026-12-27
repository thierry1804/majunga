import { useEffect, useRef, useState } from 'react'

const CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID ?? ''
const SCRIPT_SRC = 'https://accounts.google.com/gsi/client'

interface GoogleId {
  initialize: (config: { client_id: string; callback: (response: { credential: string }) => void }) => void
  renderButton: (parent: HTMLElement, options: Record<string, unknown>) => void
}

declare global {
  interface Window {
    google?: { accounts: { id: GoogleId } }
  }
}

function loadScript(): Promise<void> {
  if (window.google) return Promise.resolve()
  return new Promise((resolve, reject) => {
    const script = document.createElement('script')
    script.src = SCRIPT_SRC
    script.async = true
    script.onload = () => resolve()
    script.onerror = () => {
      script.remove()
      reject(new Error('script Google indisponible'))
    }
    document.head.appendChild(script)
  })
}

/** Bouton officiel « Continuer avec Google ». N'affiche rien sans identifiant client. */
export default function GoogleSignInButton({ onCredential }: { onCredential: (credential: string) => void }) {
  const container = useRef<HTMLDivElement>(null)
  const callback = useRef(onCredential)
  const [unavailable, setUnavailable] = useState(false)
  callback.current = onCredential

  useEffect(() => {
    if (!CLIENT_ID) return
    let cancelled = false
    loadScript()
      .then(() => {
        const parent = container.current
        if (cancelled || !parent || !window.google) return
        window.google.accounts.id.initialize({
          client_id: CLIENT_ID,
          callback: (response) => callback.current(response.credential),
        })
        window.google.accounts.id.renderButton(parent, {
          theme: 'outline',
          size: 'large',
          text: 'continue_with',
          locale: 'fr',
          width: Math.min(400, parent.clientWidth || 300),
        })
      })
      .catch(() => {
        if (!cancelled) setUnavailable(true)
      })
    return () => {
      cancelled = true
    }
  }, [])

  if (!CLIENT_ID) return null

  return (
    <div className="mt-6 space-y-6">
      <div className="flex items-center gap-3 text-sm text-ink-light">
        <span className="h-px flex-1 bg-sand-200" aria-hidden="true" />
        ou
        <span className="h-px flex-1 bg-sand-200" aria-hidden="true" />
      </div>
      {unavailable ? (
        <p className="text-center text-sm text-ink-light">
          La connexion Google est indisponible. Utilisez votre mot de passe.
        </p>
      ) : (
        <div ref={container} className="flex min-h-[44px] justify-center" />
      )}
    </div>
  )
}
