/** Contenu personnalisé : chargé au démarrage, superposé aux traductions, gardé sur l'appareil. */
import { useSyncExternalStore } from 'react'
import i18n from '../i18n/i18n'
import fr from '../i18n/locales/fr/translation.json'
import en from '../i18n/locales/en/translation.json'
import it from '../i18n/locales/it/translation.json'
import { deleteSiteContent, getSiteContent, putSiteContent } from '../api/madabookingApi'
import { FIELDS, LOCALES, Locale, SHARED_DEFAULTS, SiteContent, Values, lookup, mergeBundle, parseContent, sameContent } from './content'

const defaults = { fr, en, it }
const CACHE_KEY = 'mb.content'

let content: SiteContent = {}
const listeners = new Set<() => void>()
/** Vrai une fois la première réponse reçue (ou abandonnée) : avant, on ne montre pas l'ancienne photo. */
let settled = false

function settle() {
  if (settled) return
  settled = true
  listeners.forEach((listener) => listener())
}

function apply(next: SiteContent) {
  // Rien de neuf : inutile de redessiner tout le site
  if (sameContent(content, next)) return
  content = next
  for (const locale of LOCALES) {
    i18n.addResourceBundle(locale, 'translation', mergeBundle(defaults[locale], next[locale]), false, true)
  }
  listeners.forEach((listener) => listener())
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(next))
  } catch {
    /* stockage plein ou interdit : on se passe du cache */
  }
}

/** Lève une erreur si le serveur ne répond pas : l'éditeur ne doit pas saisir sur une version périmée. */
export async function refreshSiteContent() {
  apply(parseContent(await getSiteContent()))
}

export function startSiteContent() {
  try {
    const cached = localStorage.getItem(CACHE_KEY)
    if (cached) apply(parseContent(JSON.parse(cached)))
  } catch {
    /* cache illisible : ignoré */
  }
  // Serveur muet : on garde la dernière version connue, sinon les textes d'origine
  refreshSiteContent()
    .catch((error) => console.warn('Contenu du site non chargé:', error))
    .finally(settle)
  setTimeout(settle, 4000)
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export const useSiteContent = () => useSyncExternalStore(subscribe, () => content)
export const useContentSettled = () => useSyncExternalStore(subscribe, () => settled)

/** Coordonnée ou valeur sans langue : la personnalisée, sinon celle d'origine. */
export function useShared(key: string, fallback = SHARED_DEFAULTS[key] ?? ''): string {
  return useSiteContent()['*']?.[key] || fallback
}

/** Valeurs d'origine d'un champ, par langue (ou sous `*`). */
export function originOf(key: string): Values {
  if (FIELDS[key]?.photo) return { '*': '' }
  if (FIELDS[key]?.shared) {
    return { '*': SHARED_DEFAULTS[key] ?? lookup(fr, 'footer.address') ?? '' }
  }
  return Object.fromEntries(LOCALES.map((locale: Locale) => [locale, lookup(defaults[locale], key) ?? '']))
}

export function currentValues(key: string): Values {
  const origin = originOf(key)
  return Object.fromEntries(
    Object.entries(origin).map(([locale, value]) => [locale, content[locale as Locale]?.[key] ?? value]),
  )
}

export const isCustomised = (key: string) => Object.values(content).some((texts) => texts?.[key] !== undefined)

/** Reporte à l'écran ce que le serveur garde pour ce champ. */
function replaceField(key: string, values: Values) {
  const next: SiteContent = {}
  for (const locale of [...LOCALES, '*' as const]) {
    const texts = { ...content[locale] }
    delete texts[key]
    const value = values[locale]
    if (value) texts[key] = value
    next[locale] = texts
  }
  apply(next)
}

export async function saveField(key: string, changes: Partial<Record<Locale | '*', string | null>>) {
  if (Object.keys(changes).length) replaceField(key, await putSiteContent(key, changes))
}

export async function resetField(key: string) {
  await deleteSiteContent(key)
  replaceField(key, {})
}
