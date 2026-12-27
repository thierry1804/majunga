import { RotateCcw, Save, Trash2 } from 'lucide-react';
import { useState } from 'react'
import { FIELDS, LOCALES, Locale, Values, changesFor, resumeDraft } from '../../content/content'
import { currentValues, isCustomised, originOf, resetField, saveField } from '../../content/contentStore'
import { readDraft, writeDraft } from '../../content/pageDraft'
import Button from '../ui/Button'
import Sheet from '../admin/ui/Sheet'
import { useToast } from '../admin/ui/Toast'
import RichEditor from './RichEditor'

const LANGUAGES: Record<Locale, string> = { fr: 'Français', en: 'English', it: 'Italiano' }

export default function PageSheet({ name, onClose }: { name: string; onClose: () => void }) {
  const field = FIELDS[name]
  const toast = useToast()
  const [before] = useState<Values>(() => currentValues(name))
  const [draft] = useState(() => readDraft(name))
  const [resume] = useState(() => resumeDraft(draft, before))
  const [values, setValues] = useState<Values>(resume.values)
  const [resumed, setResumed] = useState(resume.touched)
  const [conflicts, setConflicts] = useState(resume.conflicts)
  const [locale, setLocale] = useState<Locale>('fr')
  /** Change pour recharger l'éditeur quand on abandonne le brouillon. */
  const [version, setVersion] = useState(0)
  const [saving, setSaving] = useState(false)
  const [erasing, setErasing] = useState(false)
  const [error, setError] = useState('')

  const change = (html: string) => {
    const next = { ...values, [locale]: html }
    setValues(next)
    // Le brouillon ne garde que les langues touchées, pour ne pas écraser celles d'un collègue
    writeDraft(
      name,
      Object.fromEntries(
        LOCALES.filter((l) => next[l] !== before[l]).map((l) => [
          l,
          // La version de départ reste celle du premier brouillon, pour que l'alerte persiste
          { text: next[l]!, base: (resumed ? draft[l]?.base : undefined) ?? before[l] ?? '' },
        ]),
      ),
    )
  }

  const run = async (action: () => Promise<void>, close: () => void, done: string) => {
    setError('')
    setSaving(true)
    try {
      await action()
      writeDraft(name, {})
      toast({ message: done })
      close()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Non enregistré. Réessayez.')
    } finally {
      setSaving(false)
    }
  }

  const changed = LOCALES.some((l) => values[l] !== before[l])
  const stale = values.fr !== before.fr ? LOCALES.filter((l) => l !== 'fr' && values[l] && values[l] === before[l]) : []

  return (
    <Sheet title={field.label} onClose={onClose} locked={saving}>
      {(close) => (
        <div className="space-y-4">
          {error && (
            <p role="alert" className="rounded-lg bg-terracotta-50 p-3 text-sm text-ink">
              {error}
            </p>
          )}
          {resumed && (
            <div className="rounded-lg bg-sand-100 p-3 text-sm text-ink">
              Voici votre texte non enregistré.
              {conflicts.length > 0 && (
                <strong role="alert" className="mt-1 block text-terracotta-600">
                  Quelqu’un a modifié ce texte depuis ({conflicts.map((l) => LANGUAGES[l]).join(', ')}).
                  Enregistrer le remplacera par le vôtre.
                </strong>
              )}
              <button
                type="button"
                className="ml-2 min-h-11 font-semibold text-ocean-700 underline"
                onClick={() => {
                  writeDraft(name, {})
                  setValues(before)
                  setResumed(false)
                  setConflicts([])
                  setVersion(version + 1)
                }}
              >
                <RotateCcw className="mr-1.5 inline h-4 w-4 shrink-0 align-[-0.15em]" aria-hidden="true" />
                Revenir au texte enregistré
              </button>
            </div>
          )}
          <div className="flex gap-1" role="group" aria-label="Langue du texte">
            {LOCALES.map((l) => (
              <button
                key={l}
                type="button"
                aria-pressed={locale === l}
                onClick={() => setLocale(l)}
                className={`min-h-11 flex-1 rounded-lg text-sm font-semibold ${locale === l ? 'bg-ocean-600 text-sand-50' : 'bg-sand-100 text-ink'}`}
              >
                {LANGUAGES[l]}
              </button>
            ))}
          </div>
          <RichEditor key={`${locale}-${version}`} readOnly={saving} html={values[locale] ?? ''} label={`${field.label}, ${LANGUAGES[locale]}`} onChange={change} />
          <p className="text-sm text-ink-muted">Une langue laissée vide affiche le texte français.</p>
          {stale.length > 0 && (
            <p className="rounded-lg bg-sand-100 p-3 text-sm text-ink">
              Le français a changé, pas {stale.map((l) => LANGUAGES[l]).join(' ni ')}.
            </p>
          )}
          <Button leftIcon={<Save className="h-4 w-4 shrink-0" aria-hidden="true" />}
            type="button"
            size="lg"
            fullWidth
            isLoading={saving}
            disabled={!changed}
            onClick={() => run(() => saveField(name, changesFor(values, before, originOf(name))), close, 'Enregistré dans le brouillon')}
          >
            Enregistrer
          </Button>
          {isCustomised(name) && (
            <Button leftIcon={<Trash2 className="h-4 w-4 shrink-0" aria-hidden="true" />}
              type="button"
              variant="ghost"
              size="lg"
              fullWidth
              disabled={saving}
              onClick={() => (erasing ? run(() => resetField(name), close, 'Page retirée du brouillon') : setErasing(true))}
            >
              {erasing ? 'Confirmer : effacer les trois langues' : 'Retirer la page'}
            </Button>
          )}
        </div>
      )}
    </Sheet>
  )
}
