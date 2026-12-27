import { Bus, CalendarCheck, Home, Info, LayoutGrid, LucideIcon, Map, ShieldCheck } from 'lucide-react'
import { BlockId, SectionId } from '../../layout/layout'

const ICONS: Record<BlockId, LucideIcon> = {
  hero: Home,
  trust: ShieldCheck,
  about: Info,
  tours: Map,
  shuttle: Bus,
  booking: CalendarCheck,
}

/** Icône d'une section ; toute autre est une section libre. */
export const sectionIcon = (id: SectionId) => ICONS[id as BlockId] ?? LayoutGrid

/** Icône d'un lien du menu (`#tours`, `#home`…). */
export const anchorIcon = (href: string) => {
  const id = href.slice(href.indexOf('#') + 1)
  return ICONS[(id === 'home' || id === 'main-content' ? 'hero' : id) as BlockId] ?? Home
}
