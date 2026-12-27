/**
 * Contenu personnalisé : chargé au démarrage, superposé aux traductions, gardé sur l'appareil.
 * Dans « Modifier le site » (et son aperçu), ce sont les textes du brouillon qui sont affichés et enregistrés.
 */
import { useSyncExternalStore } from 'react'
import i18n from '../i18n/i18n'
import fr from '../i18n/locales/fr/translation.json'
import en from '../i18n/locales/en/translation.json'
import it from '../i18n/locales/it/translation.json'
import { LayoutVersion, deleteDraftContent, getLayoutDraft, getSiteContent, putDraftContent } from '../api/madabookingApi'
import { Section, parseLayout } from '../layout/layout'
import { valuesOf, withValues } from './draft'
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
  // Un brouillon ne doit jamais devenir la version gardée pour les visiteurs
  if (drafting) return
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(next))
  } catch {
    /* stockage plein ou interdit : on se passe du cache */
  }
}

async function refreshSiteContent() {
  const data = await getSiteContent()
  // Entre-temps, l'écran est passé au brouillon
  if (!drafting) apply(parseContent(data))
}

function applyCached() {
  try {
    const cached = localStorage.getItem(CACHE_KEY)
    if (cached) apply(parseContent(JSON.parse(cached)))
  } catch {
    /* cache illisible : ignoré */
  }
}

/** Ce que « Modifier le site » sait du brouillon, en plus des textes affichés. */
export interface DraftInfo {
  layout: Section[]
  published: { layout: Section[]; content: SiteContent }
  revision: number
  stamp: number
  versions: LayoutVersion[]
}

let drafting = false
let info: DraftInfo | null = null

/** Affiche des textes de brouillon reçus du constructeur (aperçu). */
export function showDraft(next: SiteContent) {
  drafting = true
  apply(next)
  settle()
}

/** L'écran va travailler sur le brouillon : les textes en ligne ne doivent plus le recouvrir. */
export function holdDraft() {
  drafting = true
}

/** Relit le brouillon. Lève une erreur si le serveur ne répond pas : on ne saisit pas sur une version périmée. */
export async function refreshDraft(): Promise<DraftInfo> {
  drafting = true
  const data = await getLayoutDraft()
  info = {
    layout: parseLayout(data.layout),
    published: { layout: parseLayout(data.published.layout), content: parseContent(data.published.content) },
    revision: data.revision,
    stamp: data.stamp,
    versions: data.versions,
  }
  // L'écran a pu être quitté pendant la demande
  if (drafting) showDraft(parseContent(data.content))
  listeners.forEach((listener) => listener())
  return info
}

/** Rend au site ses textes en ligne. */
export function leaveDraft() {
  drafting = false
  info = null
  applyCached()
  refreshSiteContent().catch(() => {})
}

export function startSiteContent() {
  applyCached()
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
export const useDraftInfo = () => useSyncExternalStore(subscribe, () => info)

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
const replaceField = (key: string, values: Values) => apply(withValues(content, key, values))

type Saved = (key: string, before: Values, after: Values) => void
const savedListeners = new Set<Saved>()

/** Prévenu de chaque champ enregistré depuis une saisie : « Annuler » en a besoin. */
export function onFieldSaved(listener: Saved) {
  savedListeners.add(listener)
  return () => {
    savedListeners.delete(listener)
  }
}

/** Écrit dans le brouillon, sans prévenir : sert aussi à annuler et rétablir. */
export async function writeField(key: string, changes: Partial<Record<Locale | '*', string | null>>) {
  if (Object.keys(changes).length) replaceField(key, await putDraftContent(key, changes))
}

const announce = (key: string, before: Values) => savedListeners.forEach((listener) => listener(key, before, valuesOf(content, key)))

export async function saveField(key: string, changes: Partial<Record<Locale | '*', string | null>>) {
  const before = valuesOf(content, key)
  await writeField(key, changes)
  announce(key, before)
}

export async function resetField(key: string) {
  const before = valuesOf(content, key)
  await deleteDraftContent(key)
  replaceField(key, {})
  announce(key, before)
}
