import { Suspense, lazy, useEffect, useState } from 'react'
import ContentEditor from './ContentEditor'

// L'écran d'ordinateur (et le glisser-déposer) ne se télécharge que pour les éditeurs
const Builder = lazy(() => import('../builder/Builder'))

function useDesktop() {
  const query = '(min-width: 1024px)'
  const [desktop, setDesktop] = useState(() => window.matchMedia(query).matches)
  useEffect(() => {
    const media = window.matchMedia(query)
    const change = () => setDesktop(media.matches)
    media.addEventListener('change', change)
    return () => media.removeEventListener('change', change)
  }, [])
  return desktop
}

/** « Modifier le site » : sections et réglages sur ordinateur, la page à toucher sur téléphone. */
export default function SiteEditor() {
  return useDesktop() ? (
    <Suspense fallback={null}>
      <Builder />
    </Suspense>
  ) : (
    <ContentEditor />
  )
}
