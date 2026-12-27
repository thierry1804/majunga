/** Mise en page de l'accueil : règles, sans React ni réseau. */

export type SectionId = 'hero' | 'trust' | 'about' | 'tours' | 'shuttle' | 'booking'
export interface Section {
  id: SectionId
  hidden: boolean
}

type Colour = 'dark' | 'sand' | 'white' | 'sandLight'

/** Miroir de `LayoutRules.php` côté serveur. */
export const SECTIONS: Record<SectionId, { label: string; colour: Colour; anchor?: string }> = {
  hero: { label: 'Accueil', colour: 'dark', anchor: 'home' },
  trust: { label: 'Arguments', colour: 'sand' },
  about: { label: 'À propos', colour: 'sand', anchor: 'about' },
  tours: { label: 'Circuits', colour: 'white', anchor: 'tours' },
  shuttle: { label: 'Navette aéroport', colour: 'sandLight', anchor: 'shuttle' },
  booking: { label: 'Réservation', colour: 'white', anchor: 'booking' },
}

/** Les boutons « Réserver » y mènent : elle ne se masque pas. */
export const canHide = (id: SectionId) => id !== 'booking'

export const DEFAULT_SECTIONS: Section[] = (Object.keys(SECTIONS) as SectionId[]).map((id) => ({ id, hidden: false }))

/** Une réponse inattendue ne doit jamais casser l'accueil ; une section ajoutée plus tard reste visible. */
export function parseLayout(data: unknown): Section[] {
  const layout = data as { format?: unknown; sections?: unknown } | null
  if (layout?.format !== 1 || !Array.isArray(layout.sections)) return DEFAULT_SECTIONS

  const found: Section[] = []
  for (const entry of layout.sections as { id?: unknown; hidden?: unknown }[]) {
    const id = entry?.id as SectionId
    if (!Object.prototype.hasOwnProperty.call(SECTIONS, id as string) || found.some((s) => s.id === id)) continue
    found.push({ id, hidden: canHide(id) && entry.hidden === true })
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

export const toggle = (sections: Section[], id: SectionId) =>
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
  return shown.map(({ id }, index) => ({
    id,
    divider: index ? DIVIDERS[`${SECTIONS[shown[index - 1].id].colour}>${SECTIONS[id].colour}`] : undefined,
  }))
}

export const heroFirst = (sections: Section[]) => sections.find((s) => !s.hidden)?.id === 'hero'

/** Annuler / Rétablir. */
export interface History<T> {
  past: T[]
  present: T
  future: T[]
}

export const history = <T>(present: T): History<T> => ({ past: [], present, future: [] })
export const commit = <T>(h: History<T>, present: T): History<T> => ({ past: [...h.past, h.present], present, future: [] })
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
