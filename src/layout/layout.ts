/** Mise en page de l'accueil : règles, sans React ni réseau. */

import type { Element, FreeSection } from './elements'
import { isFilled, parseColumns } from './elements'

export type BlockId = 'hero' | 'trust' | 'about' | 'tours' | 'shuttle' | 'booking'
/** Un bloc du site, ou l'identifiant d'une section libre (`s` puis 8 caractères). */
export type SectionId = BlockId | (string & {})
export interface Block {
  id: BlockId
  hidden: boolean
}
export type Section = Block | FreeSection

export const isFree = (section: Section): section is FreeSection => 'columns' in section

type Colour = 'dark' | 'sand' | 'white' | 'sandLight'

/** Miroir de `LayoutRules.php` côté serveur. */
export const SECTIONS: Record<BlockId, { label: string; colour: Colour; anchor?: string }> = {
  hero: { label: 'Accueil', colour: 'dark', anchor: 'home' },
  trust: { label: 'Arguments', colour: 'sand' },
  about: { label: 'À propos', colour: 'sand', anchor: 'about' },
  tours: { label: 'Circuits', colour: 'white', anchor: 'tours' },
  shuttle: { label: 'Navette aéroport', colour: 'sandLight', anchor: 'shuttle' },
  booking: { label: 'Réservation', colour: 'white', anchor: 'booking' },
}

/** Les boutons « Réserver » y mènent : elle ne se masque pas. */
export const canHide = (id: SectionId) => id !== 'booking'

const isBlock = (id: string): id is BlockId => Object.prototype.hasOwnProperty.call(SECTIONS, id)

export const anchorOf = (id: SectionId) => (isBlock(id) ? SECTIONS[id].anchor : undefined)
const colourOf = (id: SectionId): Colour => (isBlock(id) ? SECTIONS[id].colour : 'white')

/** Nom montré dans le constructeur. */
export function labelOf(section: Section): string {
  if (!isFree(section)) return SECTIONS[section.id].label
  const title = section.columns.flat().find((e): e is Extract<Element, { type: 'title' }> => e.type === 'title' && !!e.text.fr)
  return title?.text.fr ?? 'Section libre'
}

export const DEFAULT_SECTIONS: Block[] = (Object.keys(SECTIONS) as BlockId[]).map((id) => ({ id, hidden: false }))

/** Une réponse inattendue ne doit jamais casser l'accueil ; une section ajoutée plus tard reste visible. */
export function parseLayout(data: unknown): Section[] {
  const layout = data as { format?: unknown; sections?: unknown } | null
  if (layout?.format !== 1 || !Array.isArray(layout.sections)) return DEFAULT_SECTIONS

  const found: Section[] = []
  for (const entry of layout.sections as { id?: unknown; hidden?: unknown; type?: unknown; columns?: unknown }[]) {
    const id = entry?.id
    if (typeof id !== 'string' || found.some((s) => s.id === id)) continue
    if (entry.type === 'free') {
      const columns = parseColumns(entry.columns)
      if (/^s[a-z0-9]{8}$/.test(id) && columns) found.push({ id, type: 'free', hidden: entry.hidden === true, columns })
    } else if (isBlock(id)) {
      found.push({ id, hidden: canHide(id) && entry.hidden === true })
    }
  }
  // Une section absente reprend sa place après celle qui la précède d'origine
  DEFAULT_SECTIONS.forEach((section, index) => {
    if (found.some((s) => s.id === section.id)) return
    const previous = DEFAULT_SECTIONS[index - 1]?.id
    found.splice(found.findIndex((s) => s.id === previous) + 1, 0, section)
  })
  return found
}

export const toData = (sections: Section[]) => ({ format: 1 as const, sections })

export function move(sections: Section[], from: number, to: number): Section[] {
  if (from === to || to < 0 || to >= sections.length || !sections[from]) return sections
  const next = [...sections]
  next.splice(to, 0, ...next.splice(from, 1))
  return next
}

export const toggle = (sections: Section[], id: SectionId): Section[] =>
  sections.map((s) => (s.id === id && canHide(id) ? { ...s, hidden: !s.hidden } : s))

export type DividerTone = 'hero-to-sand' | 'sand-to-white' | 'white-to-sand' | 'sand-to-sand-light' | 'sand-light-to-white'

/** Chaque vague est dessinée pour deux couleurs précises : ailleurs, pas de vague. */
const DIVIDERS: Partial<Record<`${Colour}>${Colour}`, DividerTone>> = {
  'dark>sand': 'hero-to-sand',
  'sand>white': 'sand-to-white',
  'white>sand': 'white-to-sand',
  'white>sandLight': 'sand-to-sand-light',
  'sandLight>white': 'sand-light-to-white',
}

/** Les sections affichées, chacune avec la vague qui la précède le cas échéant. */
export function withDividers(sections: Section[]) {
  const shown = sections.filter((s) => !s.hidden)
  return shown.map((section, index) => ({
    id: section.id,
    section,
    divider: index ? DIVIDERS[`${colourOf(shown[index - 1].id)}>${colourOf(section.id)}`] : undefined,
  }))
}

/** Ce qu'un visiteur voit : ni éléments vides, ni sections vides, ni boutons vers une section masquée. */
export function onScreen(sections: Section[]): Section[] {
  const gone = sections.filter((s) => s.hidden).map((s) => `#${anchorOf(s.id)}`)
  return sections.flatMap((section): Section[] => {
    if (section.hidden) return []
    if (!isFree(section)) return [section]
    const columns = section.columns.map((column) => column.filter((e) => isFilled(e) && !(e.type === 'button' && gone.includes(e.link))))
    return columns.flat().some((e) => e.type !== 'spacer') ? [{ ...section, columns }] : []
  })
}

export const heroFirst = (sections: Section[]) => onScreen(sections)[0]?.id === 'hero'

/** Annuler / Rétablir. */
export interface History<T> {
  past: T[]
  present: T
  future: T[]
  /** Champ en cours de frappe : ses changements successifs s'annulent d'un coup. */
  tag?: string
}

export const history = <T>(present: T): History<T> => ({ past: [], present, future: [] })
export const commit = <T>(h: History<T>, present: T, tag?: string): History<T> =>
  tag && tag === h.tag ? { ...h, present, future: [] } : { past: [...h.past, h.present], present, future: [], tag }
export const undo = <T>(h: History<T>): History<T> =>
  h.past.length ? { past: h.past.slice(0, -1), present: h.past[h.past.length - 1], future: [h.present, ...h.future] } : h
export const redo = <T>(h: History<T>): History<T> =>
  h.future.length ? { past: [...h.past, h.present], present: h.future[0], future: h.future.slice(1) } : h

/**
 * Un seul enregistrement à la fois, avec la révision reçue du précédent ; les gestes faits entre-temps
 * sont regroupés dans l'envoi suivant.
 */
export function createSaver<T>(start: number, send: (value: T, revision: number) => Promise<number>) {
  let revision = start
  let waiting: { value: T } | null = null
  let running: Promise<void> | null = null

  const run = async () => {
    try {
      while (waiting) {
        const { value } = waiting
        waiting = null
        revision = await send(value, revision)
      }
    } finally {
      // Libéré au moment même où la file est vide : aucun geste ne reste en plan
      running = null
      waiting = null
    }
  }

  return {
    revision: () => revision,
    push(value: T): Promise<void> {
      waiting = { value }
      return (running ??= run())
    },
  }
}

export * from './elements'
