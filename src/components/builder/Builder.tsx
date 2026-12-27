import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Monitor, MousePointerClick, Pencil, Redo2, Smartphone, Type, Undo2, ArrowLeft, LogIn, RotateCw, Upload } from 'lucide-react';
import { getLayoutVersion, replaceDraftContent, saveLayoutDraft } from '../../api/madabookingApi'
import { LOCALES, parseContent, sameContent } from '../../content/content'
import { holdDraft, leaveDraft, onFieldSaved, refreshDraft, useDraftInfo, useSiteContent, writeField } from '../../content/contentStore'
import { Texts, changedTexts, recordText, recordTexts, textWrites, valuesOf } from '../../content/draft'
import {
  DEFAULT_SECTIONS,
  History,
  LIMITS,
  Section,
  SectionId,
  addSection,
  commit,
  createSaver,
  history,
  isFree,
  parseLayout,
  redo,
  toData,
  undo,
} from '../../layout/layout'
import { ToastProvider, useToast } from '../admin/ui/Toast'
import Button from '../ui/Button'
import PublishSheet, { sameLayout } from '../content/PublishSheet'
import { useContentSheets } from '../content/useContentSheets'
import Inspector, { Selection } from './Inspector'
import PreviewFrame from './PreviewFrame'
import SectionList from './SectionList'

const DELAY = 600
const PREVIEW_LANGUAGES = { fr: 'Page en français', en: 'Page en anglais', it: 'Page en italien' }
const same = (a: Section[], b: Section[]) => JSON.stringify(a) === JSON.stringify(b)

/** Une étape d'« Annuler » : la disposition, et les textes modifiés depuis l'ouverture. */
interface Step {
  sections: Section[]
  texts: Texts
}

/** « Modifier le site » sur ordinateur : disposition, textes et photos, en brouillon. */
export default function Builder() {
  const { i18n } = useTranslation()
  /** Le brouillon n'est demandé qu'une fois l'écran passé en mode brouillon. */
  const [held, setHeld] = useState(false)

  useEffect(() => {
    // On rend la langue qu'on avait en arrivant
    const initial = i18n.language
    holdDraft()
    setHeld(true)
    return () => {
      leaveDraft()
      i18n.changeLanguage(initial)
    }
  }, [i18n])

  return (
    <ToastProvider>
      <div className="admin">
        {held && <Loader />}
      </div>
    </ToastProvider>
  )
}

interface Loaded {
  sections: Section[]
  revision: number
}

/** Charge le brouillon ; « Recharger » repart de ce que le serveur a. */
function Loader() {
  const [data, setData] = useState<Loaded | null>(null)
  const [failed, setFailed] = useState(false)
  const [round, setRound] = useState(0)

  useEffect(() => {
    let active = true
    setData(null)
    setFailed(false)
    refreshDraft()
      .then((draft) => {
        if (active) setData({ sections: draft.layout, revision: draft.revision })
      })
      .catch(() => active && setFailed(true))
    return () => {
      active = false
    }
  }, [round])

  const reload = () => setRound((n) => n + 1)

  if (failed || !data) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center gap-4 bg-sand-50 p-6 text-center">
        <p role="status" className="text-ink">
          {failed ? 'Le serveur ne répond pas.' : 'Chargement du brouillon…'}
        </p>
        {failed && <Button leftIcon={<RotateCw className="h-4 w-4 shrink-0" aria-hidden="true" />} onClick={reload}>Réessayer</Button>}
        <Link to="/admin" className="text-ocean-700 underline">
          <ArrowLeft className="mr-1.5 inline h-4 w-4 shrink-0 align-[-0.15em]" aria-hidden="true" />
          Retour à l’admin
        </Link>
      </div>
    )
  }

  return <Workbench key={round} initial={data} onReload={reload} />
}

function Workbench({ initial, onReload }: { initial: Loaded; onReload: () => void }) {
  const toast = useToast()
  const { i18n } = useTranslation()
  const locale = (i18n.resolvedLanguage ?? 'fr').slice(0, 2)
  const content = useSiteContent()
  const draft = useDraftInfo()!
  const { open, pick: pickTexts, sheets } = useContentSheets()
  const [state, setState] = useState<History<Step>>(() => history({ sections: initial.sections, texts: {} }))
  /** Dernière mise en page que le serveur a bien reçue. */
  const [saved, setSaved] = useState(initial.sections)
  const [problem, setProblem] = useState<{ message: string; status?: number } | null>(null)
  const [publishing, setPublishing] = useState(false)
  const [phone, setPhone] = useState(false)
  /** « Naviguer » : les boutons de la page agissent, pour atteindre ses fenêtres et ses messages. */
  const [browsing, setBrowsing] = useState(false)
  const [show, setShow] = useState<{ id: SectionId; at: number } | null>(null)
  const [saver] = useState(() => createSaver<Section[]>(initial.revision, (sections, revision) => saveLayoutDraft(toData(sections), revision)))
  const sections = state.present.sections
  const asked = useRef(initial.sections)
  const timer = useRef(0)

  const save = useCallback(
    async (next: Section[]) => {
      window.clearTimeout(timer.current)
      timer.current = 0
      asked.current = next
      try {
        await saver.push(next)
        setSaved(next)
        setProblem(null)
      } catch (error) {
        const status = (error as { status?: number }).status
        // Réseau coupé : le navigateur donne un message anglais
        setProblem({ status, message: status && error instanceof Error ? error.message : 'Brouillon non enregistré : le serveur ne répond pas.' })
        throw error
      }
    },
    [saver],
  )

  // Le brouillon s'enregistre seul, peu après le dernier geste
  useEffect(() => {
    if (same(sections, asked.current)) return
    timer.current = window.setTimeout(() => save(sections).catch(() => {}), DELAY)
    return () => window.clearTimeout(timer.current)
  }, [sections, save])


  // En quittant l'écran, ce que le serveur n'a pas reçu part sans attendre
  const latest = useRef(sections)
  latest.current = sections
  const received = useRef(saved)
  received.current = saved
  useEffect(
    () => () => {
      if (!same(latest.current, received.current)) saver.push(latest.current).catch(() => {})
    },
    [saver],
  )

  const change = useCallback((update: (sections: Section[]) => Section[], tag?: string) => {
    // Sur l'état du moment : une photo peut arriver après d'autres gestes
    setState((h) => {
      const next = update(h.present.sections)
      return same(next, h.present.sections) ? h : commit(h, { ...h.present, sections: next }, tag)
    })
  }, [])

  // Un texte ou une photo enregistrés depuis un panneau : une étape à annuler
  useEffect(() => onFieldSaved((key, before, after) => setState((h) => recordText(h, key, before, after))), [])

  /** Les écritures d'« Annuler » partent une à une, dans l'ordre des clics. */
  const writes = useRef(Promise.resolve())
  const [pending, setPending] = useState(0)
  const enqueue = (write: () => Promise<unknown>) => {
    setPending((n) => n + 1)
    const done = () => setPending((n) => n - 1)
    writes.current = writes.current.then(write).then(
      () => done(),
      () => {
        done()
        toast({ tone: 'error', message: 'Texte non enregistré : le serveur ne répond pas.' })
        refreshDraft().catch(() => {})
      },
    )
  }

  const status = problem ? 'failed' : same(sections, saved) && !pending ? 'saved' : 'saving'
  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => status !== 'saved' && e.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [status])

  const [selection, setSelection] = useState<Selection | null>(null)
  const selected = sections.find((s) => s.id === selection?.section)
  const element = selected && isFree(selected) ? selected.columns.flat().find((e) => e.id === selection?.element) : undefined
  const pick = useCallback((section: string, element?: string) => setSelection({ section, element }), [])
  /** Recharge l'éditeur de texte quand le contenu change sans frappe. */
  const [epoch, setEpoch] = useState(0)
  /** Photos en cours d'envoi : publier maintenant les laisserait de côté. */
  const [uploads, setUploads] = useState(0)
  const upload = useCallback((step: 1 | -1) => setUploads((n) => n + step), [])
  const step = (move: typeof undo<Step>) => {
    const next = move(state)
    setState(next)
    setEpoch((n) => n + 1)
    textWrites(state.present.texts, next.present.texts).forEach(({ key, changes }) => enqueue(() => writeField(key, changes)))
  }

  const add = (columns: number) => {
    const next = addSection(sections, columns)
    const added = next.find((s) => !sections.includes(s))!
    change(() => next)
    setSelection({ section: added.id })
    setShow({ id: added.id, at: Date.now() })
  }

  /** La liste des changements doit partir d'un brouillon à jour. */
  const review = async () => {
    try {
      if (!same(sections, saved)) await save(sections)
      await writes.current
      setPublishing(true)
    } catch {
      /* le bandeau d'erreur est affiché */
    }
  }

  const restore = async (choice: string) => {
    if (!choice) return
    try {
      const version = choice === 'origin' ? { layout: null, content: null } : await getLayoutVersion(Number(choice))
      const restored = version.layout ? parseLayout(version.layout) : DEFAULT_SECTIONS
      let edits: { key: string; before: Record<string, string>; after: Record<string, string> }[] = []
      if (version.content) {
        const wanted = parseContent(version.content)
        await writes.current
        const current = (await refreshDraft(), currentContent.current)
        edits = changedTexts(current, wanted).map(({ key }) => ({ key, before: valuesOf(current, key), after: valuesOf(wanted, key) }))
        await replaceDraftContent(wanted)
      }
      // Dès que le serveur a accepté : ce qui est remplacé doit pouvoir s'annuler
      setState((h) => recordTexts(h, edits, { sections: restored }))
      await refreshDraft().catch(() => {})
      setEpoch((n) => n + 1)
      toast({ message: 'Reprise dans le brouillon. Publiez pour la mettre en ligne.' })
    } catch {
      toast({ tone: 'error', message: 'Version non reprise. Réessayez.' })
    }
  }

  const currentContent = useRef(content)
  currentContent.current = content
  const draftDiffers = !sameLayout(sections, draft.published.layout) || !sameContent(content, draft.published.content)

  return (
    <div className="flex h-dvh flex-col bg-sand-100">
      <header className="flex flex-wrap items-center gap-2 border-b border-sand-300 bg-white px-4 py-2">
        <Link
          to="/admin"
          onClick={(e) => {
            if (problem && !window.confirm('Le brouillon n’est pas enregistré. Quitter et perdre les derniers changements ?')) e.preventDefault()
          }}
          className="flex min-h-11 items-center rounded-lg border border-ocean-600 px-3 text-sm font-medium text-ocean-700"
        >
          <ArrowLeft className="mr-1.5 inline h-4 w-4 shrink-0 align-[-0.15em]" aria-hidden="true" />
          Terminer
        </Link>
        <p className="mr-auto pl-2 text-sm font-semibold text-ink">
          Modifier le site
          <span role="status" className="block text-xs font-normal text-ink-muted">
            {status === 'saving' ? 'Enregistrement…' : status === 'failed' ? 'Brouillon non enregistré' : draftDiffers ? 'Brouillon enregistré, pas encore publié' : 'Identique au site'}
          </span>
        </p>
        <button type="button" className="admin-icon-button disabled:opacity-30" disabled={!state.past.length} onClick={() => step(undo)} aria-label="Annuler" title="Annuler">
          <Undo2 className="h-5 w-5" aria-hidden="true" />
        </button>
        <button type="button" className="admin-icon-button disabled:opacity-30" disabled={!state.future.length} onClick={() => step(redo)} aria-label="Rétablir" title="Rétablir">
          <Redo2 className="h-5 w-5" aria-hidden="true" />
        </button>
        <div className="flex" role="group" aria-label="Ce que fait un clic">
          {[
            { on: false, Icon: Pencil, label: 'Modifier', help: 'Un clic sur un texte ou une photo ouvre sa saisie' },
            { on: true, Icon: MousePointerClick, label: 'Naviguer', help: 'Les boutons de la page agissent, rien n’est envoyé' },
          ].map(({ on, Icon, label, help }) => (
            <button
              key={label}
              type="button"
              aria-pressed={browsing === on}
              title={help}
              onClick={() => setBrowsing(on)}
              className={`flex min-h-11 items-center gap-1.5 rounded-lg px-3 text-sm font-semibold ${browsing === on ? 'bg-ocean-600 text-sand-50' : 'text-ink-muted'}`}
            >
              <Icon className="h-4 w-4" aria-hidden="true" />
              {label}
            </button>
          ))}
        </div>
        <div className="flex" role="group" aria-label="Aperçu">
          {[
            { on: false, Icon: Monitor, label: 'Aperçu ordinateur' },
            { on: true, Icon: Smartphone, label: 'Aperçu téléphone' },
          ].map(({ on, Icon, label }) => (
            <button
              key={label}
              type="button"
              aria-pressed={phone === on}
              aria-label={label}
              title={label}
              onClick={() => setPhone(on)}
              className={`flex min-h-11 w-11 items-center justify-center rounded-lg ${phone === on ? 'bg-ocean-600 text-sand-50' : 'text-ink-muted'}`}
            >
              <Icon className="h-5 w-5" aria-hidden="true" />
            </button>
          ))}
        </div>
        <div className="flex" role="group" aria-label="Langue affichée">
          {LOCALES.map((l) => (
            <button
              key={l}
              type="button"
              aria-pressed={locale === l}
              aria-label={PREVIEW_LANGUAGES[l]}
              title={PREVIEW_LANGUAGES[l]}
              onClick={() => i18n.changeLanguage(l)}
              className={`min-h-11 w-10 rounded-lg text-sm font-semibold uppercase ${locale === l ? 'bg-ocean-600 text-sand-50' : 'text-ink-muted'}`}
            >
              {l}
            </button>
          ))}
        </div>
        <select aria-label="Reprendre une version" className="admin-field !w-auto" value="" onChange={(e) => restore(e.target.value)}>
          <option value="">Versions…</option>
          {draft.versions.map((version) => (
            <option key={version.id} value={version.id}>
              {new Date(version.publishedAt).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' })} · {version.author}
            </option>
          ))}
          <option value="origin">Disposition d’origine</option>
        </select>
        <Button leftIcon={<Upload className="h-4 w-4 shrink-0" aria-hidden="true" />} type="button" disabled={!draftDiffers || uploads > 0} onClick={review}>
          Publier
        </Button>
      </header>

      {problem && (
        <div role="alert" className="flex items-center gap-3 bg-terracotta-50 px-4 py-2 text-sm text-ink">
          <span className="flex-1">{problem.message}</span>
          {problem.status === 401 && (
            // Dans un autre onglet : les changements d'ici restent à l'écran
            <a href="/admin" target="_blank" rel="noreferrer" className="flex min-h-11 items-center font-semibold text-ocean-700 underline">
              <LogIn className="mr-1.5 inline h-4 w-4 shrink-0 align-[-0.15em]" aria-hidden="true" />
              Se reconnecter
            </a>
          )}
          <button
            type="button"
            onClick={problem.status === 409 ? onReload : () => save(sections).catch(() => {})}
            className="min-h-11 font-semibold text-ocean-700 underline"
          >
            <RotateCw className="mr-1.5 inline h-4 w-4 shrink-0 align-[-0.15em]" aria-hidden="true" />
            {problem.status === 409 ? 'Recharger le brouillon' : 'Réessayer'}
          </button>
        </div>
      )}

      <div className="flex min-h-0 flex-1">
        {/* Sur un petit écran, les réglages prennent la place de la liste */}
        <aside className={`w-[22rem] shrink-0 overflow-y-auto border-r border-sand-300 bg-sand-50 p-3 ${selected ? 'hidden xl:block' : ''}`}>
          <h2 className="mb-2 text-sm font-semibold text-ink-muted">Sections, de haut en bas</h2>
          <fieldset disabled={publishing} className="min-w-0">
            <SectionList
              sections={sections}
              selected={selected?.id}
              onChange={(next) => change(() => next)}
              onShow={(id) => {
                setShow({ id, at: Date.now() })
                setSelection({ section: id })
              }}
            />
            <div className="mt-4" role="group" aria-label="Ajouter une section">
              <p className="mb-1 text-sm font-semibold text-ink-muted">Ajouter une section</p>
              <div className="grid grid-cols-4 gap-1">
                {[1, 2, 3, 4].map((columns) => (
                  <button
                    key={columns}
                    type="button"
                    disabled={sections.filter(isFree).length >= LIMITS.sections}
                    onClick={() => add(columns)}
                    aria-label={`Ajouter une section de ${columns} colonne${columns > 1 ? 's' : ''}`}
                    className="flex min-h-11 items-center justify-center gap-0.5 rounded-lg border border-sand-300 bg-white p-2 hover:border-ocean-600 disabled:opacity-40"
                  >
                    {Array.from({ length: columns }, (_, i) => (
                      <span key={i} aria-hidden="true" className="h-5 flex-1 rounded-sm bg-ocean-200" />
                    ))}
                  </button>
                ))}
              </div>
            </div>
          </fieldset>
          <p className="mt-3 text-sm text-ink-muted">Glissez une section pour la déplacer. Cliquez un texte ou une photo de la page pour le changer.</p>
          <Button type="button" variant="ghost" fullWidth onClick={() => pickTexts()}>
            <Type className="mr-2 h-4 w-4" aria-hidden="true" />
            Tous les textes
          </Button>
        </aside>
        <main className="flex min-w-0 flex-1 flex-col p-4">
          <PreviewFrame
            sections={sections}
            content={content}
            locale={locale}
            phone={phone}
            browsing={browsing}
            show={show}
            selected={selection?.element ?? selected?.id ?? null}
            onPick={pick}
            onEdit={(keys) => (keys.length === 1 ? open(keys[0]) : pickTexts(keys))}
          />
        </main>
        {selected && (
          <Inspector
            sections={sections}
            section={selected}
            element={element}
            epoch={epoch}
            readOnly={publishing}
            onChange={change}
            onSelect={setSelection}
            onUpload={upload}
          />
        )}
      </div>
      {sheets}
      {publishing && (
        <PublishSheet shownRevision={saver.revision} onReload={onReload} onDiscarded={onReload} onClose={() => setPublishing(false)} />
      )}
    </div>
  )
}
