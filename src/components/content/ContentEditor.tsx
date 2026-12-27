import { ArrowLeft, MousePointerClick, Pencil, Type, Upload } from 'lucide-react';
import { MouseEvent, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { EditContext } from '../../content/Editable'
import { ToastProvider } from '../admin/ui/Toast'
import { holdDraft, leaveDraft, refreshDraft, useDraftInfo, useSiteContent } from '../../content/contentStore'
import Landing from '../Landing'
import { useContentSheets } from './useContentSheets'
import { textsAt, useTextMarks } from './useTextMarks'
import PublishSheet, { sameLayout } from './PublishSheet'
import Button from '../ui/Button'
import { LOCALES, sameContent } from '../../content/content'
import { keepHere } from '../../content/keepHere'

/** « Modifier le site » sur téléphone : la page en brouillon, avec ses textes à toucher. */
export default function ContentEditor() {
  return (
    <ToastProvider raised>
      <Editor />
    </ToastProvider>
  )
}

function Editor() {
  const { i18n } = useTranslation()
  const { open, pick, sheets } = useContentSheets()
  const [browsing, setBrowsing] = useState(false)
  const [publishing, setPublishing] = useState(false)
  const draft = useDraftInfo()
  const content = useSiteContent()
  const changed = !!draft && (!sameLayout(draft.layout, draft.published.layout) || !sameContent(content, draft.published.content))
  useTextMarks()
  const current = (i18n.resolvedLanguage ?? 'fr').slice(0, 2)

  // On rend au visiteur la langue qu'il avait en arrivant
  useEffect(() => {
    const initial = i18n.language
    return () => {
      i18n.changeLanguage(initial)
    }
  }, [i18n])

  // Dès l'entrée, pour ne pas montrer une page périmée
  const [unreachable, setUnreachable] = useState(false)
  const load = () => {
    setUnreachable(false)
    refreshDraft().catch(() => setUnreachable(true))
  }
  useEffect(() => {
    holdDraft()
    load()
    return leaveDraft
  }, [])

  /** Les liens et boutons du site n'agissent pas : toucher un texte l'ouvre. */
  const touch = (e: MouseEvent) => {
    if (browsing) return keepHere(e)
    const target = e.target as HTMLElement
    if (target.closest('.content-editable, [data-edit-ui]')) return
    if (target.closest('[data-account]')) return keepHere(e)
    const keys = textsAt(target)
    if (!keys.length && !target.closest('a, button, input, select, textarea, label, [role="button"]')) return
    e.preventDefault()
    e.stopPropagation()
    if (keys.length) pick(keys)
  }

  const tab = (on: boolean) => `min-h-11 rounded-lg px-3 text-sm font-semibold ${on ? 'bg-ocean-600 text-sand-50' : 'text-ink-muted'}`

  return (
    <>
      <EditContext.Provider value={browsing ? null : open}>
        <div
          className={browsing ? 'pb-32' : 'content-editing pb-32'}
          onClickCapture={touch}
          onMouseDownCapture={(e) => !browsing && (e.target as HTMLElement).closest('select') && e.preventDefault()}
          onSubmitCapture={(e) => {
            e.preventDefault()
            e.stopPropagation()
          }}
        >
          <Landing draft={draft?.layout} />
        </div>
      </EditContext.Provider>

      <div className="admin">
        <div className="fixed inset-x-0 bottom-0 z-[55] space-y-1 border-t border-sand-300 bg-white px-3 py-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] shadow-elevated">
          <div className="flex items-center gap-2">
            <p className="min-w-0 flex-1 text-sm font-semibold leading-tight text-ink">
              <span role="status">{draft ? (changed ? 'Non publié' : 'Identique au site') : unreachable ? 'Non chargé' : 'Chargement…'}</span>
              {unreachable && !draft ? (
                <button type="button" onClick={load} className="block text-xs font-semibold text-ocean-700 underline">
                  Réessayer
                </button>
              ) : (
                <span className="block text-xs font-normal text-ink-muted">{browsing ? 'Rien n’est envoyé' : 'Touchez un texte'}</span>
              )}
            </p>
            <Link to="/admin" className="flex min-h-11 items-center rounded-lg border border-ocean-600 px-3 text-sm font-medium text-ocean-700">
              <ArrowLeft className="mr-1.5 inline h-4 w-4 shrink-0 align-[-0.15em]" aria-hidden="true" />
              Terminer
            </Link>
            <Button leftIcon={<Upload className="h-4 w-4 shrink-0" aria-hidden="true" />} type="button" disabled={!changed} onClick={() => setPublishing(true)}>
              Publier
            </Button>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-1">
            <div className="flex" role="group" aria-label="Ce que fait un toucher">
              <button type="button" aria-pressed={!browsing} onClick={() => setBrowsing(false)} className={tab(!browsing)}>
                <Pencil className="mr-1.5 inline h-4 w-4 shrink-0 align-[-0.15em]" aria-hidden="true" />
                Modifier
              </button>
              <button type="button" aria-pressed={browsing} onClick={() => setBrowsing(true)} className={tab(browsing)}>
                <MousePointerClick className="mr-1.5 inline h-4 w-4 shrink-0 align-[-0.15em]" aria-hidden="true" />
                Naviguer
              </button>
            </div>
            <div className="flex" role="group" aria-label="Langue affichée">
              {LOCALES.map((locale) => (
                <button
                  key={locale}
                  type="button"
                  aria-pressed={current === locale}
                  onClick={() => i18n.changeLanguage(locale)}
                  className={`${tab(current === locale)} w-10 !px-0 uppercase`}
                >
                  {locale}
                </button>
              ))}
            </div>
            <button type="button" onClick={() => pick()} className="min-h-11 text-sm font-semibold text-ocean-700 underline underline-offset-4">
              <Type className="mr-1.5 inline h-4 w-4 shrink-0 align-[-0.15em]" aria-hidden="true" />
              Tous les textes
            </button>
          </div>
        </div>
        {sheets}
        {publishing && <PublishSheet onClose={() => setPublishing(false)} />}
      </div>
    </>
  )
}
