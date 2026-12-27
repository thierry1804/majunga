import { MouseEvent, useEffect, useState } from 'react'
import Landing from '../Landing'
import { Section, SectionId, parseLayout } from '../../layout/layout'

export type ToPreview = { type: 'layout'; layout: unknown } | { type: 'show'; id: SectionId }

/** Le brouillon, affiché dans le cadre du constructeur. Rien n'y est envoyé. */
export default function Preview() {
  const [sections, setSections] = useState<Section[]>()

  useEffect(() => {
    const receive = (event: MessageEvent<ToPreview>) => {
      // Seul le constructeur, sur ce même site, peut piloter l'aperçu
      if (event.origin !== window.location.origin || event.source !== window.parent) return
      if (event.data.type === 'layout') setSections(parseLayout(event.data.layout))
      else document.querySelector(`[data-section="${event.data.id}"]`)?.scrollIntoView({ behavior: 'smooth' })
    }
    window.addEventListener('message', receive)
    window.parent.postMessage({ type: 'ready' }, window.location.origin)
    return () => window.removeEventListener('message', receive)
  }, [])

  const keepHere = (e: MouseEvent) => {
    const link = (e.target as HTMLElement).closest('a')
    if (link && !link.getAttribute('href')?.startsWith('#')) e.preventDefault()
  }

  return (
    <div
      onClickCapture={keepHere}
      onSubmitCapture={(e) => {
        e.preventDefault()
        e.stopPropagation()
      }}
    >
      <Landing sections={sections} />
    </div>
  )
}
