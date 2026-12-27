import { Pencil } from 'lucide-react';
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import fr from '../../i18n/locales/fr/translation.json'
import { FIELDS, SECTIONS } from '../../content/content'
import { useSiteContent } from '../../content/contentStore'
import Sheet from '../admin/ui/Sheet'

const flatten = (node: object, path = ''): string[] =>
  Object.entries(node).flatMap(([key, value]) =>
    typeof value === 'string' ? [path + key] : flatten(value as object, `${path}${key}.`),
  )

const ALL = [...flatten(fr).filter((key) => key.includes('.')), ...Object.keys(FIELDS).filter((key) => FIELDS[key].shared && !FIELDS[key].photo)]

/** Tous les textes du site, y compris ceux qu'on ne voit pas à l'écran (messages, étapes du paiement). */
export default function TextsSheet({ only, onPick, onClose }: { only?: string[]; onPick: (key: string) => void; onClose: () => void }) {
  const { i18n } = useTranslation()
  const content = useSiteContent()
  const [query, setQuery] = useState('')
  const locale = (i18n.resolvedLanguage ?? 'fr').slice(0, 2)

  const textOf = (key: string): string =>
    FIELDS[key]?.shared
      ? (content['*']?.[key] ?? FIELDS[key].label)
      : String(i18n.getResource(locale, 'translation', key) ?? '')

  const needle = query.trim().toLowerCase()
  const keys = (only ?? ALL).filter((key) => !needle || textOf(key).toLowerCase().includes(needle))
  const sectionOf = (key: string) => (FIELDS[key]?.shared ? 'Coordonnées' : (SECTIONS[key.split('.')[0]] ?? 'Autre'))
  const groups = [...new Set(keys.map(sectionOf))]

  return (
    <Sheet title={only ? 'Quel texte ?' : 'Tous les textes'} onClose={onClose}>
      {() => (
        <div className="space-y-4">
          {!only && (
            <input
              type="search"
              className="admin-field"
              placeholder="Chercher un mot du texte"
              aria-label="Chercher un texte"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          )}
          {groups.map((group) => (
            <section key={group}>
              <h3 className="mb-1 text-sm font-semibold text-ink-muted">{group}</h3>
              <ul className="divide-y divide-sand-200 rounded-lg border border-sand-300 bg-white">
                {keys
                  .filter((key) => sectionOf(key) === group)
                  .map((key) => (
                    <li key={key}>
                      <button type="button" onClick={() => onPick(key)} className="min-h-11 w-full px-3 py-2 text-left text-sm text-ink">
                        <Pencil className="mr-1.5 inline h-4 w-4 shrink-0 align-[-0.15em]" aria-hidden="true" />
                        {textOf(key)}
                      </button>
                    </li>
                  ))}
              </ul>
            </section>
          ))}
          {keys.length === 0 && <p className="text-sm text-ink-muted">Aucun texte ne contient ces mots.</p>}
        </div>
      )}
    </Sheet>
  )
}
