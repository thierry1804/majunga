import { MouseEvent, Suspense, lazy, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { EditContext } from '../../content/Editable'
import { ToastProvider, useToast } from '../admin/ui/Toast'
import { refreshSiteContent } from '../../content/contentStore'
import Landing from '../Landing'
import FieldSheet from './FieldSheet'
import PhotoSheet from './PhotoSheet'
import Sheet from '../admin/ui/Sheet'
import Button from '../ui/Button'
import { FIELDS, LOCALES } from '../../content/content'

// L'éditeur de texte mis en forme ne se charge que quand on ouvre une page
const PageSheet = lazy(() =>
  // Réseau coupé ou site mis à jour entre-temps : on le dit au lieu d'un écran blanc
  import('./PageSheet').catch(() => ({ default: ReloadNotice })),
)

function ReloadNotice({ onClose }: { name: string; onClose: () => void }) {
  return (
    <Sheet title="Éditeur indisponible" onClose={onClose}>
      {() => (
        <Button type="button" size="lg" fullWidth onClick={() => window.location.reload()}>
          Recharger la page
        </Button>
      )}
    </Sheet>
  )
}

/** Les liens et boutons du site n'agissent pas pendant qu'on le modifie. */
function freeze(e: MouseEvent) {
  const target = e.target as HTMLElement
  if (target.closest('.content-editable, [data-edit-ui]')) return
  if (target.closest('a, button, input, select, textarea, label, [role="button"]')) {
    e.preventDefault()
    e.stopPropagation()
  }
}

/** « Modifier le site » : la page publique, avec ses textes à toucher. */
export default function ContentEditor() {
  return (
    <ToastProvider raised>
      <Editor />
    </ToastProvider>
  )
}

function Editor() {
  const { i18n } = useTranslation()
  const toast = useToast()
  const [name, setName] = useState<string | null>(null)
  const current = (i18n.resolvedLanguage ?? 'fr').slice(0, 2)

  // On rend au visiteur la langue qu'il avait en arrivant
  useEffect(() => {
    const initial = i18n.language
    return () => {
      i18n.changeLanguage(initial)
    }
  }, [i18n])

  /** On relit le serveur avant toute saisie : un collègue a pu passer, ou le premier chargement échouer. */
  const open = async (key: string) => {
    try {
      await refreshSiteContent()
      setName(key)
    } catch {
      toast({ tone: 'error', message: 'Le serveur ne répond pas. Réessayez avant de modifier.' })
    }
  }

  // Dès l'entrée, pour ne pas montrer une page périmée
  useEffect(() => {
    refreshSiteContent().catch(() => {})
  }, [])

  return (
    <>
      <EditContext.Provider value={open}>
        <div
          className="content-editing pb-20"
          onClickCapture={freeze}
          onSubmitCapture={(e) => {
            e.preventDefault()
            e.stopPropagation()
          }}
        >
          <Landing />
        </div>
      </EditContext.Provider>

      <div className="admin">
        <div className="fixed inset-x-0 bottom-0 z-[55] flex items-center gap-2 border-t border-sand-300 bg-white px-3 py-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] shadow-elevated">
          <p className="min-w-0 flex-1 text-sm font-semibold leading-tight text-ink">
            Vous modifiez le site
            <span className="block text-xs font-normal text-ink-muted">Touchez un texte ou une photo</span>
          </p>
          <div className="flex" role="group" aria-label="Langue affichée">
            {LOCALES.map((locale) => (
              <button
                key={locale}
                type="button"
                aria-pressed={current === locale}
                onClick={() => i18n.changeLanguage(locale)}
                className={`min-h-11 w-10 rounded-lg text-sm font-semibold uppercase ${
                  current === locale ? 'bg-ocean-600 text-sand-50' : 'text-ink-muted'
                }`}
              >
                {locale}
              </button>
            ))}
          </div>
          <Link to="/admin" className="flex min-h-11 items-center rounded-lg border border-ocean-600 px-3 text-sm font-medium text-ocean-700">
            Terminer
          </Link>
        </div>
        <Suspense fallback={null}>
          {name &&
            (FIELDS[name].page ? (
              <PageSheet key={name} name={name} onClose={() => setName(null)} />
            ) : FIELDS[name].photo ? (
              <PhotoSheet key={name} name={name} onClose={() => setName(null)} />
            ) : (
              <FieldSheet key={name} name={name} onClose={() => setName(null)} />
            ))}
        </Suspense>
      </div>
    </>
  )
}
