import { RotateCw, Trash2, Upload } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { discardDraft, publishLayout } from '../../api/madabookingApi'
import fr from '../../i18n/locales/fr/translation.json'
import { FIELDS, fieldFor, lookup, unmark } from '../../content/content'
import { DraftInfo, refreshDraft, useSiteContent } from '../../content/contentStore'
import { changedTexts } from '../../content/draft'
import { startLayout } from '../../layout/layoutStore'
import { Section, toData } from '../../layout/layout'
import Sheet from '../admin/ui/Sheet'
import { useToast } from '../admin/ui/Toast'
import Button from '../ui/Button'

const LANGUAGES = { fr: 'français', en: 'anglais', it: 'italien', '*': '' }

export const sameLayout = (a: Section[], b: Section[]) => JSON.stringify(toData(a)) === JSON.stringify(toData(b))

interface Props {
  /** Révision de la disposition affichée à l'écran (ordinateur) : une autre veut dire qu'un collègue est passé. */
  shownRevision?: () => number
  onDiscarded?: () => void
  /** Recharger l'écran pour voir la disposition d'un collègue. */
  onReload?: () => void
  onClose: () => void
}

/** Ce qui va changer pour les visiteurs, avant de publier ou d'abandonner. */
export default function PublishSheet({ shownRevision, onDiscarded, onReload, onClose }: Props) {
  const toast = useToast()
  const { i18n } = useTranslation()
  const content = useSiteContent()
  const [draft, setDraft] = useState<DraftInfo | null>(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [discarding, setDiscarding] = useState(false)

  const load = useCallback(
    () =>
      refreshDraft()
        .then(setDraft)
        .catch(() => setError('Le serveur ne répond pas. Fermez et réessayez.')),
    [],
  )
  useEffect(() => {
    load()
  }, [load])

  const texts = draft ? changedTexts(draft.published.content, content) : []
  const layoutChanged = !!draft && !sameLayout(draft.layout, draft.published.layout)
  const nothing = !!draft && !texts.length && !layoutChanged
  const elsewhere = !!draft && !!shownRevision && draft.revision !== shownRevision()

  const nameOf = (key: string) => {
    const field = fieldFor(key, lookup(fr, key) ?? '')
    if (FIELDS[key]) return field.label
    // Plusieurs textes partagent le libellé de leur rubrique : on en montre les premiers mots
    const words = unmark(String(i18n.getResource('fr', 'translation', key) ?? ''))
    return `${field.label} : « ${words.length > 50 ? `${words.slice(0, 50)}…` : words} »`
  }

  const run = async (action: () => Promise<void>, close: () => void) => {
    setBusy(true)
    setError('')
    try {
      await action()
      close()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Non enregistré. Réessayez.')
      // Ce qui a changé entre-temps s'affiche, et se confirme à nouveau
      setDiscarding(false)
      await load()
    } finally {
      setBusy(false)
    }
  }

  const publish = async () => {
    await publishLayout(draft!.revision, draft!.stamp)
    toast({ message: 'Publié : les visiteurs voient ces changements' })
    await refreshDraft().catch(() => {})
    // Le site de cet onglet suit, sans rechargement
    startLayout()
  }

  const discard = async () => {
    await discardDraft(draft!.revision, draft!.stamp)
    toast({ message: 'Brouillon abandonné' })
    await refreshDraft().catch(() => {})
    onDiscarded?.()
  }

  return (
    <Sheet title="Publier le brouillon" onClose={onClose} locked={busy}>
      {(close) => (
        <div className="space-y-4">
          {error && (
            <p role="alert" className="rounded-lg bg-terracotta-50 p-3 text-sm text-ink">
              {error}
            </p>
          )}
          {!draft && !error && <p role="status" className="text-sm text-ink-muted">Chargement…</p>}
          {elsewhere && (
            <div role="alert" className="rounded-lg bg-terracotta-50 p-3 text-sm text-ink">
              La disposition a été modifiée ailleurs. Rechargez-la avant de publier.
              <Button leftIcon={<RotateCw className="h-4 w-4 shrink-0" aria-hidden="true" />} type="button" variant="ghost" fullWidth onClick={onReload}>
                Recharger le brouillon
              </Button>
            </div>
          )}
          {nothing && <p className="text-sm text-ink-muted">Rien à publier : le brouillon est identique au site.</p>}
          {draft && !nothing && (
            <>
              <p className="text-sm text-ink-muted">Ce qui va changer pour les visiteurs, y compris les changements de vos collègues :</p>
              <ul className="divide-y divide-sand-200 rounded-lg border border-sand-300 bg-white text-sm text-ink">
                {layoutChanged && <li className="px-3 py-2">Disposition de l’accueil : sections, ordre ou mise en forme</li>}
                {texts.map(({ key, locales }) => (
                  <li key={key} className="px-3 py-2">
                    {nameOf(key)}
                    {locales[0] !== '*' && <span className="text-ink-muted"> ({locales.map((l) => LANGUAGES[l]).join(', ')})</span>}
                  </li>
                ))}
              </ul>
              <Button leftIcon={<Upload className="h-4 w-4 shrink-0" aria-hidden="true" />} type="button" size="lg" fullWidth isLoading={busy && !discarding} disabled={busy || elsewhere} onClick={() => run(publish, close)}>
                Publier
              </Button>
              <Button leftIcon={<Trash2 className="h-4 w-4 shrink-0" aria-hidden="true" />}
                type="button"
                variant="ghost"
                size="lg"
                fullWidth
                disabled={busy}
                onClick={() => (discarding ? run(discard, close) : setDiscarding(true))}
              >
                {discarding ? 'Confirmer : effacer ces changements' : 'Abandonner le brouillon'}
              </Button>
            </>
          )}
        </div>
      )}
    </Sheet>
  )
}
