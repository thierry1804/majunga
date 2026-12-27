/** Sections libres : colonnes et éléments. Miroir de `LayoutRules.php`, sans React ni réseau. */
import type { Section } from './layout'
import { Style, parseStyle } from './style'

export type Locale = 'fr' | 'en' | 'it'
export type Texts = Partial<Record<Locale, string>>

export type Element = { id: string; style?: Style } & (
  | { type: 'title'; size: 'xl' | 'large' | 'small'; text: Texts }
  | { type: 'text'; html: Texts }
  | { type: 'image'; file: string; alt: Texts }
  | { type: 'button'; label: Texts; link: string }
  | { type: 'spacer'; size: 's' | 'm' | 'l' }
  | { type: 'divider' }
)
export type ElementType = Element['type']

export interface FreeSection {
  id: string
  type: 'free'
  hidden: boolean
  columns: Element[][]
  style?: Style
}

export const ELEMENTS: Record<ElementType, string> = {
  title: 'Titre',
  text: 'Texte',
  image: 'Image',
  button: 'Bouton',
  spacer: 'Espace',
  divider: 'Séparateur',
}

export const LIMITS = { sections: 20, columns: 4, elements: 20, line: 200, html: 50000 }

export const ANCHORS = { '#booking': 'Réservation', '#tours': 'Circuits', '#shuttle': 'Navette aéroport', '#about': 'À propos' }

export const isLink = (link: string) =>
  link === '' || Object.prototype.hasOwnProperty.call(ANCHORS, link) || (link.length <= 500 && /^(https?:\/\/|mailto:|tel:)[^\s"<>]+$/i.test(link))

/** La langue demandée, sinon le français. */
export const textIn = (texts: Texts, locale: string) => texts[locale as Locale] || texts.fr || ''

const any = (texts: Texts) => Object.values(texts).some(Boolean)

/** A-t-il quelque chose à montrer au visiteur ? */
export function isFilled(element: Element) {
  switch (element.type) {
    case 'title':
      return any(element.text)
    case 'text':
      return any(element.html)
    case 'image':
      return !!element.file
    case 'button':
      return any(element.label) && !!element.link
    default:
      return true
  }
}

// ——— Lecture ———

const texts = (value: unknown): Texts => {
  const entries = (['fr', 'en', 'it'] as const).map((l) => [l, (value as Texts | null)?.[l]] as const)
  return Object.fromEntries(entries.filter(([, text]) => typeof text === 'string' && text))
}

function parseElement(value: unknown): Element | null {
  const e = value as Record<string, unknown> | null
  const id = e?.id
  if (!e || typeof id !== 'string' || !/^e[a-z0-9]{8}$/.test(id)) return null
  switch (e.type) {
    case 'title':
      return { id, type: 'title', size: e.size === 'small' || e.size === 'xl' ? e.size : 'large', text: texts(e.text) }
    case 'text':
      return { id, type: 'text', html: texts(e.html) }
    case 'image':
      return { id, type: 'image', file: typeof e.file === 'string' && /^[\w-]{1,250}\.webp$/.test(e.file) ? e.file : '', alt: texts(e.alt) }
    case 'button':
      return { id, type: 'button', label: texts(e.label), link: typeof e.link === 'string' && isLink(e.link) ? e.link : '' }
    case 'spacer':
      return { id, type: 'spacer', size: e.size === 's' || e.size === 'l' ? e.size : 'm' }
    case 'divider':
      return { id, type: 'divider' }
    default:
      return null
  }
}

function parseStyled(value: unknown): Element | null {
  const element = parseElement(value)
  const style = element && parseStyle((value as { style?: unknown }).style, element.type)
  return element && style ? { ...element, style } : element
}

export function parseColumns(value: unknown): Element[][] | null {
  if (!Array.isArray(value) || !value.length) return null
  return value.slice(0, LIMITS.columns).map((column) => (Array.isArray(column) ? column.flatMap((e) => parseStyled(e) ?? []) : []))
}

// ——— Modifications ———

const newId = (prefix: 's' | 'e') => prefix + Array.from({ length: 8 }, () => Math.floor(Math.random() * 36).toString(36)).join('')

export function newElement(type: ElementType): Element {
  const id = newId('e')
  switch (type) {
    case 'title':
      return { id, type, size: 'large', text: {} }
    case 'text':
      return { id, type, html: {} }
    case 'image':
      return { id, type, file: '', alt: {} }
    case 'button':
      return { id, type, label: {}, link: '#booking' }
    case 'spacer':
      return { id, type, size: 'm' }
    case 'divider':
      return { id, type }
  }
}

const free = (section: Section): section is FreeSection => 'columns' in section

/** Avant la réservation, qui ferme en général la page. */
export function addSection(sections: Section[], columns: number): Section[] {
  const added: FreeSection = { id: newId('s'), type: 'free', hidden: false, columns: Array.from({ length: columns }, () => []) }
  const at = sections.findIndex((s) => s.id === 'booking')
  const next = [...sections]
  next.splice(at < 0 ? next.length : at, 0, added)
  return next
}

export function duplicate(sections: Section[], id: string): Section[] {
  const at = sections.findIndex((s) => s.id === id)
  const source = sections[at]
  if (!source || !free(source)) return sections
  const copy: FreeSection = { ...source, id: newId('s'), columns: source.columns.map((column) => column.map((e) => ({ ...e, id: newId('e') }))) }
  const next = [...sections]
  next.splice(at + 1, 0, copy)
  return next
}

export const removeSection = (sections: Section[], id: string) => sections.filter((s) => s.id !== id || !free(s))

/** Applique un changement aux colonnes d'une section libre. */
const inSection = (sections: Section[], match: (s: FreeSection) => boolean, change: (columns: Element[][]) => Element[][]) =>
  sections.map((s) => (free(s) && match(s) ? { ...s, columns: change(s.columns) } : s))

const holding = (elementId: string) => (s: FreeSection) => s.columns.some((column) => column.some((e) => e.id === elementId))

const lastColumn = (columns: Element[][], count: number) => [...(columns[count - 1] ?? []), ...columns.slice(count).flat()]

/** Réunir des colonnes ne doit pas dépasser ce que le serveur accepte. */
export const canSetColumns = (section: FreeSection, count: number) => lastColumn(section.columns, count).length <= LIMITS.elements

/** Les éléments d'une colonne retirée rejoignent la dernière gardée. */
export const setColumns = (sections: Section[], id: string, count: number) =>
  inSection(sections, (s) => s.id === id, (columns) => {
    const last = lastColumn(columns, count)
    if (last.length > LIMITS.elements) return columns
    return Array.from({ length: count }, (_, i) => (i === count - 1 ? last : (columns[i] ?? [])))
  })

export const moveColumn = (sections: Section[], id: string, from: number, step: -1 | 1) =>
  inSection(sections, (s) => s.id === id, (columns) => {
    const next = [...columns]
    if (next[from] && next[from + step]) [next[from], next[from + step]] = [next[from + step], next[from]]
    return next
  })

export const addElement = (sections: Section[], id: string, column: number, element: Element) =>
  inSection(sections, (s) => s.id === id, (columns) =>
    columns.map((c, i) => (i === column && c.length < LIMITS.elements ? [...c, element] : c)),
  )

export const updateElement = (sections: Section[], elementId: string, patch: object) =>
  inSection(sections, holding(elementId), (columns) =>
    columns.map((c) => c.map((e) => (e.id === elementId ? ({ ...e, ...patch } as Element) : e))),
  )

export const removeElement = (sections: Section[], elementId: string) =>
  inSection(sections, holding(elementId), (columns) => columns.map((c) => c.filter((e) => e.id !== elementId)))

export const duplicateElement = (sections: Section[], elementId: string) =>
  inSection(sections, holding(elementId), (columns) =>
    columns.map((c) => {
      const at = c.findIndex((e) => e.id === elementId)
      return at < 0 || c.length >= LIMITS.elements ? c : [...c.slice(0, at + 1), { ...c[at], id: newId('e') }, ...c.slice(at + 1)]
    }),
  )

/** Dans la même section : autre colonne, autre place. */
export const moveElement = (sections: Section[], elementId: string, column: number, index: number) =>
  inSection(sections, holding(elementId), (columns) => {
    const element = columns.flat().find((e) => e.id === elementId)!
    const next = columns.map((c) => c.filter((e) => e.id !== elementId))
    if (!next[column] || next[column].length >= LIMITS.elements) return columns
    next[column].splice(index, 0, element)
    return next
  })
