/** Brouillon des textes et photos : ce qui change, et comment l'annuler. Sans React ni réseau. */
import { History, commit } from '../layout/layout'
import { LOCALES, Locale, SiteContent, Values } from './content'

type Slot = Locale | '*'
const SLOTS: Slot[] = [...LOCALES, '*']

/** Les langues touchées d'un champ, et leur valeur ; `null` : le texte d'origine. */
export type Touched = Partial<Record<Slot, string | null>>
/** Ce que cette personne a changé depuis l'ouverture de l'écran, à une étape donnée. */
export type Texts = Record<string, Touched>
export interface Change {
  key: string
  changes: Touched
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

const changedSlots = (a: Touched, b: Touched) => SLOTS.filter((slot) => (a[slot] ?? null) !== (b[slot] ?? null))

const pick = (values: Touched, slots: Slot[]): Touched => Object.fromEntries(slots.map((slot) => [slot, values[slot] ?? null]))

/** Ce qu'il faut enregistrer pour passer d'une étape à l'autre : seulement les langues qui diffèrent. */
export function textWrites(from: Texts, to: Texts): Change[] {
  return Object.keys(to).flatMap((key) => {
    const slots = changedSlots(from[key] ?? {}, to[key])
    return slots.length ? [{ key, changes: pick(to[key], slots) }] : []
  })
}

/**
 * Ajoute à l'historique, en une étape, ce qui vient d'être enregistré. Seules les langues changées sont
 * retenues : « Annuler » ne doit pas toucher à celles d'un collègue. Les étapes plus anciennes reçoivent
 * la valeur d'avant.
 */
export function recordTexts<T extends { texts: Texts }>(
  h: History<T>,
  edits: { key: string; before: Touched; after: Touched }[],
  patch?: Partial<T>,
): History<T> {
  const changed = edits.map((e) => ({ ...e, slots: changedSlots(e.before, e.after) })).filter((e) => e.slots.length)
  if (!changed.length && !patch) return h
  const fill = (step: T) => {
    const texts = { ...step.texts }
    for (const { key, before, slots } of changed) texts[key] = { ...pick(before, slots), ...texts[key] }
    return { ...step, texts }
  }
  const filled = { ...h, past: h.past.map(fill), present: fill(h.present), future: h.future.map(fill) }
  const texts = { ...filled.present.texts }
  for (const { key, after, slots } of changed) texts[key] = { ...texts[key], ...pick(after, slots) }
  return commit(filled, { ...filled.present, ...patch, texts })
}

export const recordText = <T extends { texts: Texts }>(h: History<T>, key: string, before: Touched, after: Touched) =>
  recordTexts(h, [{ key, before, after }])

/** Les champs qui diffèrent entre ce qui est en ligne et le brouillon. */
export function changedTexts(published: SiteContent, draft: SiteContent) {
  const keys = [...new Set(SLOTS.flatMap((slot) => Object.keys({ ...published[slot], ...draft[slot] })))].sort()
  return keys.flatMap((key) => {
    const locales = changedSlots(valuesOf(published, key), valuesOf(draft, key))
    return locales.length ? [{ key, locales }] : []
  })
}
