/** Brouillon des textes et photos : ce qui change, et comment l'annuler. Sans React ni réseau. */
import { History, commit } from '../layout/layout'
import { LOCALES, Locale, SiteContent, Values } from './content'

type Slot = Locale | '*'
const SLOTS: Slot[] = [...LOCALES, '*']

/** Les champs modifiés depuis l'ouverture de l'écran, avec leur valeur à cette étape. */
export type Texts = Record<string, Values>
export interface Change {
  key: string
  changes: Partial<Record<Slot, string | null>>
}

export function valuesOf(content: SiteContent, key: string): Values {
  return Object.fromEntries(SLOTS.flatMap((slot) => (content[slot]?.[key] === undefined ? [] : [[slot, content[slot]![key]]])))
}

export function withValues(content: SiteContent, key: string, values: Values): SiteContent {
  const next: SiteContent = {}
  for (const slot of SLOTS) {
    const texts = { ...content[slot] }
    delete texts[key]
    if (values[slot]) texts[key] = values[slot]!
    if (Object.keys(texts).length) next[slot] = texts
  }
  return next
}

const changedSlots = (a: Values, b: Values) => SLOTS.filter((slot) => a[slot] !== b[slot])

/** Ce qu'il faut enregistrer pour passer d'une étape à l'autre : seulement les langues qui diffèrent. */
export function textWrites(from: Texts, to: Texts): Change[] {
  return Object.keys(to).flatMap((key) => {
    const slots = changedSlots(from[key] ?? {}, to[key])
    return slots.length ? [{ key, changes: Object.fromEntries(slots.map((slot) => [slot, to[key][slot] ?? null])) }] : []
  })
}

/**
 * Ajoute à l'historique, en une étape, des champs qui viennent d'être enregistrés. Les étapes plus
 * anciennes ne les connaissaient pas : elles reçoivent leur valeur d'avant.
 */
export function recordTexts<T extends { texts: Texts }>(
  h: History<T>,
  edits: { key: string; before: Values; after: Values }[],
  patch?: Partial<T>,
): History<T> {
  const changed = edits.filter(({ before, after }) => changedSlots(before, after).length)
  if (!changed.length && !patch) return h
  const known = Object.fromEntries(changed.map(({ key, before }) => [key, before]))
  const fill = (step: T) => ({ ...step, texts: { ...known, ...step.texts } })
  const filled = { ...h, past: h.past.map(fill), present: fill(h.present), future: h.future.map(fill) }
  const texts = { ...filled.present.texts, ...Object.fromEntries(changed.map(({ key, after }) => [key, after])) }
  return commit(filled, { ...filled.present, ...patch, texts })
}

export const recordText = <T extends { texts: Texts }>(h: History<T>, key: string, before: Values, after: Values) =>
  recordTexts(h, [{ key, before, after }])

/** Les champs qui diffèrent entre ce qui est en ligne et le brouillon. */
export function changedTexts(published: SiteContent, draft: SiteContent) {
  const keys = [...new Set(SLOTS.flatMap((slot) => Object.keys({ ...published[slot], ...draft[slot] })))].sort()
  return keys.flatMap((key) => {
    const locales = changedSlots(valuesOf(published, key), valuesOf(draft, key))
    return locales.length ? [{ key, locales }] : []
  })
}
