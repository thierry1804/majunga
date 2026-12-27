import { RotateCcw, Save } from 'lucide-react';
import { FormEvent, useState } from 'react'
import { Locale, Values, changesFor, fieldFor, lostPlaceholders, staleLocales } from '../../content/content'
import { currentValues, isCustomised, originOf, resetField, saveField } from '../../content/contentStore'
import Button from '../ui/Button'
import Sheet from '../admin/ui/Sheet'
import { useToast } from '../admin/ui/Toast'

const LANGUAGES = { fr: 'Français', en: 'English', it: 'Italiano' }

export default function FieldSheet({ name, onClose }: { name: string; onClose: () => void }) {
  const toast = useToast()
  const origin = originOf(name)
  const field = fieldFor(name, origin.fr ?? '')
  const variables = lostPlaceholders('', origin.fr ?? '')
  const [before] = useState<Values>(() => currentValues(name))
  const [values, setValues] = useState<Values>(before)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const stale = field.shared ? [] : staleLocales(values, origin)

  const run = async (action: () => Promise<void>, close: () => void, done: string) => {
    setError('')
    setSaving(true)
    try {
      await action()
      toast({ message: done })
      close()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Non enregistré. Réessayez.')
    } finally {
      setSaving(false)
    }
  }

  const submit = (e: FormEvent, close: () => void) => {
    e.preventDefault()
    const lost = (Object.keys(origin) as (Locale | '*')[]).flatMap((l) =>
      values[l]?.trim() ? lostPlaceholders(values[l]!, origin[l] ?? '') : [],
    )
    if (lost.length) return setError(`Gardez ${[...new Set(lost)].join(' et ')} : le site y met la bonne valeur.`)
    run(() => saveField(name, changesFor(values, before, origin)), close, 'Enregistré dans le brouillon')
  }

  return (
    <Sheet title={field.label} onClose={onClose} locked={saving}>
      {(close) => (
        <form onSubmit={(e) => submit(e, close)} className="space-y-4">
          {error && (
            <p role="alert" className="rounded-lg bg-terracotta-50 p-3 text-sm text-ink">
              {error}
            </p>
          )}
          {(Object.keys(origin) as (Locale | '*')[]).map((locale) => {
            const props = {
              className: 'admin-field mt-1',
              value: values[locale] ?? '',
              placeholder: origin[locale],
              onChange: (e: { target: { value: string } }) => setValues({ ...values, [locale]: e.target.value }),
            }
            return (
              <label key={locale} className="field-label">
                {locale === '*' ? field.label : LANGUAGES[locale]}
                {field.multiline ? (
                  <textarea rows={3} maxLength={2000} {...props} />
                ) : (
                  <input type={field.input ?? 'text'} maxLength={field.shared ? 200 : 2000} {...props} />
                )}
              </label>
            )
          })}
          {variables.length > 0 && (
            <p className="text-sm text-ink-muted">Gardez {variables.join(' et ')} : le site y met la bonne valeur.</p>
          )}
          {field.help && <p className="text-sm text-ink-muted">{field.help}</p>}
          {stale.length > 0 && (
            <p className="rounded-lg bg-sand-100 p-3 text-sm text-ink">
              Le français a changé, pas {stale.map((l) => LANGUAGES[l]).join(' ni ')} : les visiteurs de ces langues
              liront encore l’ancien texte.
            </p>
          )}
          <Button leftIcon={<Save className="h-4 w-4 shrink-0" aria-hidden="true" />} type="submit" size="lg" fullWidth isLoading={saving}>
            Enregistrer
          </Button>
          {isCustomised(name) && (
            <Button leftIcon={<RotateCcw className="h-4 w-4 shrink-0" aria-hidden="true" />} variant="ghost" size="lg" fullWidth type="button" disabled={saving} onClick={() => run(() => resetField(name), close, 'Texte d’origine remis dans le brouillon')}>
              Remettre le texte d’origine
            </Button>
          )}
        </form>
      )}
    </Sheet>
  )
}
