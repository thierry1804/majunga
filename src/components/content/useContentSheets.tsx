import { RotateCw } from 'lucide-react';
import { ReactNode, Suspense, lazy, useState } from 'react'
import { FIELDS } from '../../content/content'
import { refreshDraft } from '../../content/contentStore'
import Sheet from '../admin/ui/Sheet'
import { useToast } from '../admin/ui/Toast'
import Button from '../ui/Button'
import FieldSheet from './FieldSheet'
import PhotoSheet from './PhotoSheet'
import TextsSheet from './TextsSheet'

// L'éditeur de texte mis en forme ne se charge que quand on ouvre une page
const PageSheet = lazy(() =>
  // Réseau coupé ou site mis à jour entre-temps : on le dit au lieu d'un écran blanc
  import('./PageSheet').catch(() => ({ default: ReloadNotice })),
)

function ReloadNotice({ onClose }: { name: string; onClose: () => void }) {
  return (
    <Sheet title="Éditeur indisponible" onClose={onClose}>
      {() => (
        <Button leftIcon={<RotateCw className="h-4 w-4 shrink-0" aria-hidden="true" />} type="button" size="lg" fullWidth onClick={() => window.location.reload()}>
          Recharger la page
        </Button>
      )}
    </Sheet>
  )
}

/** Les panneaux de saisie des textes, photos et pages, communs au téléphone et à l'ordinateur. */
export function useContentSheets(): {
  open: (key: string) => void
  /** Plusieurs textes au même endroit : on demande lequel. Sans liste : tous les textes. */
  pick: (keys?: string[]) => void
  sheets: ReactNode
} {
  const toast = useToast()
  const [name, setName] = useState<string | null>(null)
  const [list, setList] = useState<{ only?: string[] } | null>(null)

  /** On relit le serveur avant toute saisie : un collègue a pu passer, ou le premier chargement échouer. */
  const open = async (key: string) => {
    setList(null)
    try {
      await refreshDraft()
      setName(key)
    } catch {
      toast({ tone: 'error', message: 'Le serveur ne répond pas. Réessayez avant de modifier.' })
    }
  }

  const pick = (keys?: string[]) => (keys?.length === 1 ? open(keys[0]) : setList({ only: keys }))

  const sheets = (
    <>
      {list && <TextsSheet only={list.only} onPick={open} onClose={() => setList(null)} />}
      <Suspense fallback={null}>
        {name &&
          (FIELDS[name]?.page ? (
            <PageSheet key={name} name={name} onClose={() => setName(null)} />
          ) : FIELDS[name]?.photo ? (
            <PhotoSheet key={name} name={name} onClose={() => setName(null)} />
          ) : (
            <FieldSheet key={name} name={name} onClose={() => setName(null)} />
          ))}
      </Suspense>
    </>
  )

  return { open, pick, sheets }
}
