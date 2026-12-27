import { MouseEvent, useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import Landing from '../Landing'
import { EditContext } from '../../content/Editable'
import { parseContent } from '../../content/content'
import { holdDraft, showDraft } from '../../content/contentStore'
import { textsAt, useTextMarks } from '../content/useTextMarks'
import { keepHere } from '../../content/keepHere'
import { Section, SectionId, parseLayout } from '../../layout/layout'

export type ToPreview =
  | { type: 'layout'; layout: unknown; content: unknown; locale: string; browsing: boolean }
  | { type: 'show'; id: SectionId }
  | { type: 'select'; id: string | null }
export type FromPreview =
  | { type: 'ready' }
  | { type: 'pick'; section: string; element?: string }
  | { type: 'edit'; keys: string[] }

const say = (message: FromPreview) => window.parent.postMessage(message, window.location.origin)
const edit = (key: string) => say({ type: 'edit', keys: [key] })

/** Le brouillon, affiché dans le cadre du constructeur. Rien n'y est envoyé. */
export default function Preview() {
  const [sections, setSections] = useState<Section[]>()
  const [selected, setSelected] = useState<string | null>(null)
  const [browsing, setBrowsing] = useState(false)
  const { i18n } = useTranslation()
  useTextMarks()

  useEffect(() => {
    const receive = (event: MessageEvent<ToPreview>) => {
      // Seul le constructeur, sur ce même site, peut piloter l'aperçu
      if (event.origin !== window.location.origin || event.source !== window.parent) return
      const message = event.data
      if (message.type === 'layout') {
        setSections(parseLayout(message.layout))
        setBrowsing(message.browsing)
        showDraft(parseContent(message.content))
        if (i18n.language !== message.locale) i18n.changeLanguage(message.locale)
      }
      else if (message.type === 'select') setSelected(message.id)
      // Une section tout juste ajoutée n'est pas encore dessinée
      else setTimeout(() => document.querySelector(`[data-section="${message.id}"]`)?.scrollIntoView({ behavior: 'smooth' }), 100)
    }
    window.addEventListener('message', receive)
    holdDraft()
    say({ type: 'ready' })
    return () => window.removeEventListener('message', receive)
  }, [i18n])

  /** Toucher un texte ouvre sa saisie ; un élément d'une section libre le choisit dans le constructeur. */
  const click = (e: MouseEvent) => {
    if (browsing) return keepHere(e)
    const target = e.target as HTMLElement
    const element = target.closest<HTMLElement>('[data-el]')?.dataset.el
    const section = target.closest<HTMLElement>('[data-section]')?.dataset.section
    if (section && /^s[a-z0-9]{8}$/.test(section)) {
      say({ type: 'pick', section, element })
      e.preventDefault()
      e.stopPropagation()
      return
    }
    // Ces repères-là appellent `edit` eux-mêmes
    if (target.closest('.content-editable, [data-edit-ui]')) return
    const keys = textsAt(target)
    if (!keys.length) return keepHere(e)
    e.preventDefault()
    e.stopPropagation()
    say({ type: 'edit', keys })
  }

  return (
    <div
      className={browsing ? undefined : 'content-editing'}
      onMouseDownCapture={(e) => !browsing && (e.target as HTMLElement).closest('select') && e.preventDefault()}
      onClickCapture={click}
      onSubmitCapture={(e) => {
        e.preventDefault()
        e.stopPropagation()
      }}
    >
      {/* Comme sur un téléphone : la barre de défilement ne prend pas de largeur */}
      <style>{'html{scrollbar-width:none}'}</style>
      {!browsing && selected && /^([se][a-z0-9]{8}|hero|trust|about|tours|shuttle|booking)$/.test(selected) && (
        <style>{`[data-el="${selected}"],[data-section="${selected}"]{outline:3px solid #0f5e5e;outline-offset:4px}`}</style>
      )}
      <EditContext.Provider value={browsing ? null : edit}>
        <Landing sections={sections} />
      </EditContext.Provider>
    </div>
  )
}
