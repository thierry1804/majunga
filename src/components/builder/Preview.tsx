import { MouseEvent, useEffect, useState } from 'react'
import Landing from '../Landing'
import { keepHere } from '../../content/keepHere'
import { Section, SectionId, parseLayout } from '../../layout/layout'

export type ToPreview =
  | { type: 'layout'; layout: unknown }
  | { type: 'show'; id: SectionId }
  | { type: 'select'; id: string | null }
export type FromPreview = { type: 'ready' } | { type: 'pick'; section: string; element?: string }

const say = (message: FromPreview) => window.parent.postMessage(message, window.location.origin)

/** Le brouillon, affiché dans le cadre du constructeur. Rien n'y est envoyé. */
export default function Preview() {
  const [sections, setSections] = useState<Section[]>()
  const [selected, setSelected] = useState<string | null>(null)

  useEffect(() => {
    const receive = (event: MessageEvent<ToPreview>) => {
      // Seul le constructeur, sur ce même site, peut piloter l'aperçu
      if (event.origin !== window.location.origin || event.source !== window.parent) return
      const message = event.data
      if (message.type === 'layout') setSections(parseLayout(message.layout))
      else if (message.type === 'select') setSelected(message.id)
      // Une section tout juste ajoutée n'est pas encore dessinée
      else setTimeout(() => document.querySelector(`[data-section="${message.id}"]`)?.scrollIntoView({ behavior: 'smooth' }), 100)
    }
    window.addEventListener('message', receive)
    say({ type: 'ready' })
    return () => window.removeEventListener('message', receive)
  }, [])

  /** Toucher un élément d'une section libre le choisit dans le constructeur. */
  const click = (e: MouseEvent) => {
    const target = e.target as HTMLElement
    const element = target.closest<HTMLElement>('[data-el]')?.dataset.el
    const section = target.closest<HTMLElement>('[data-section]')?.dataset.section
    if (section && /^s[a-z0-9]{8}$/.test(section)) {
      say({ type: 'pick', section, element })
      e.preventDefault()
      e.stopPropagation()
    } else keepHere(e)
  }

  return (
    <div
      onClickCapture={click}
      onSubmitCapture={(e) => {
        e.preventDefault()
        e.stopPropagation()
      }}
    >
      {/* Comme sur un téléphone : la barre de défilement ne prend pas de largeur */}
      <style>{'html{scrollbar-width:none}'}</style>
      {selected && /^([se][a-z0-9]{8}|hero|trust|about|tours|shuttle|booking)$/.test(selected) && (
        <style>{`[data-el="${selected}"],[data-section="${selected}"]{outline:3px solid #0f5e5e;outline-offset:4px}`}</style>
      )}
      <Landing sections={sections} />
    </div>
  )
}
