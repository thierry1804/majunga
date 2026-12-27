/** Mise en page publiée : chargée au démarrage, gardée sur l'appareil. */
import { createContext, useContext, useSyncExternalStore } from 'react'
import { getPublicLayout } from '../api/madabookingApi'
import { DEFAULT_SECTIONS, Section, SectionId, parseLayout, toData } from './layout'

const CACHE_KEY = 'mb.layout'
let published: Section[] = DEFAULT_SECTIONS
const listeners = new Set<() => void>()

function apply(next: Section[]) {
  // Même mise en page : on ne redessine pas
  if (JSON.stringify(next) === JSON.stringify(published)) return
  published = next
  listeners.forEach((listener) => listener())
}

export function startLayout() {
  try {
    const cached = localStorage.getItem(CACHE_KEY)
    if (cached) apply(parseLayout(JSON.parse(cached)))
  } catch {
    /* cache illisible : ignoré */
  }
  getPublicLayout()
    .then((data) => {
      const next = parseLayout(data)
      apply(next)
      localStorage.setItem(CACHE_KEY, JSON.stringify(toData(next)))
    })
    // Serveur muet : dernière version connue, sinon la page d'origine
    .catch((error) => console.warn('Mise en page non chargée:', error))
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export const usePublishedSections = () => useSyncExternalStore(subscribe, () => published)

/** La mise en page affichée : la publiée, ou le brouillon dans l'aperçu. */
export const LayoutContext = createContext<Section[]>(DEFAULT_SECTIONS)

export const useSections = () => useContext(LayoutContext)

export function useShown() {
  const sections = useSections()
  return (id: SectionId) => !sections.find((s) => s.id === id)?.hidden
}
