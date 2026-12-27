import { Suspense, lazy, useState } from 'react'
import ContentEditor from './ContentEditor'

// L'écran d'ordinateur (et le glisser-déposer) ne se télécharge que pour les éditeurs
const Builder = lazy(() => import('../builder/Builder'))

/** « Modifier le site » : sections et réglages sur ordinateur, la page à toucher sur téléphone. */
export default function SiteEditor() {
  // Choisi à l'entrée : tourner la tablette en pleine saisie ne doit rien fermer
  const [desktop] = useState(() => window.matchMedia('(min-width: 1024px)').matches)
  return desktop ? (
    <Suspense fallback={null}>
      <Builder />
    </Suspense>
  ) : (
    <ContentEditor />
  )
}
