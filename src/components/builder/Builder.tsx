import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Monitor, Redo2, Smartphone, Undo2 } from 'lucide-react'
import { LayoutVersion, getLayoutDraft, getLayoutVersion, getPublicLayout, publishLayout, saveLayoutDraft } from '../../api/madabookingApi'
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
import Inspector, { Selection } from './Inspector'
import PreviewFrame from './PreviewFrame'
import SectionList from './SectionList'

const DELAY = 600
const same = (a: Section[], b: Section[]) => JSON.stringify(a) === JSON.stringify(b)

function useDesktop() {
  const query = '(min-width: 1024px)'
  const [desktop, setDesktop] = useState(() => window.matchMedia(query).matches)
  useEffect(() => {
    const media = window.matchMedia(query)
    const change = () => setDesktop(media.matches)
    media.addEventListener('change', change)
    return () => media.removeEventListener('change', change)
  }, [])
  return desktop
}

/** « Composer l'accueil » : sur ordinateur seulement. */
export default function Builder() {
  const desktop = useDesktop()

  return (
    <ToastProvider>
      <div className="admin">
        {desktop ? (
          <Loader />
        ) : (
          <div className="flex min-h-dvh flex-col items-center justify-center gap-4 bg-sand-50 p-6 text-center">
            <p className="text-ink">La composition de l’accueil se fait sur un ordinateur.</p>
            <Link to="/admin/contenu" className="flex min-h-11 items-center rounded-lg bg-ocean-600 px-4 font-medium text-sand-50">
              Modifier les textes et les photos
            </Link>
          </div>
        )}
      </div>
    </ToastProvider>
  )
}

interface Loaded {
  sections: Section[]
  published: Section[]
  revision: number
  versions: LayoutVersion[]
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
    Promise.all([getLayoutDraft(), getPublicLayout()])
      .then(([draft, published]) => {
        if (active) setData({ sections: parseLayout(draft.layout), published: parseLayout(published), revision: draft.revision, versions: draft.versions })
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
        {failed && <Button onClick={reload}>Réessayer</Button>}
        <Link to="/admin" className="text-ocean-700 underline">
          Retour à l’admin
        </Link>
      </div>
    )
  }

  return <Workbench key={round} initial={data} onReload={reload} />
}

function Workbench({ initial, onReload }: { initial: Loaded; onReload: () => void }) {
  const toast = useToast()
  const [state, setState] = useState<History<Section[]>>(() => history(initial.sections))
  const [published, setPublished] = useState(initial.published)
  const [versions, setVersions] = useState(initial.versions)
  /** Dernière mise en page que le serveur a bien reçue. */
  const [saved, setSaved] = useState(initial.sections)
  const [problem, setProblem] = useState<{ message: string; status?: number } | null>(null)
  const [publishing, setPublishing] = useState(false)
  const [phone, setPhone] = useState(false)
  const [show, setShow] = useState<{ id: SectionId; at: number } | null>(null)
  const [saver] = useState(() => createSaver<Section[]>(initial.revision, (sections, revision) => saveLayoutDraft(toData(sections), revision)))
  const sections = state.present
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

  const status = problem ? 'failed' : same(sections, saved) ? 'saved' : 'saving'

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

  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => status !== 'saved' && e.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [status])

  // Rien ne bouge pendant une publication : ce qui part est ce qu'on voit
  const locked = useRef(false)
  const change = useCallback((update: (sections: Section[]) => Section[], tag?: string) => {
    if (locked.current) return
    // Sur l'état du moment : une photo peut arriver après d'autres gestes
    setState((h) => {
      const next = update(h.present)
      return same(next, h.present) ? h : commit(h, next, tag)
    })
  }, [])

  const [selection, setSelection] = useState<Selection | null>(null)
  const selected = sections.filter(isFree).find((s) => s.id === selection?.section)
  const element = selected?.columns.flat().find((e) => e.id === selection?.element)
  const pick = useCallback((section: string, element?: string) => setSelection({ section, element }), [])
  /** Recharge l'éditeur de texte quand le contenu change sans frappe. */
  const [epoch, setEpoch] = useState(0)
  /** Photos en cours d'envoi : publier maintenant les laisserait de côté. */
  const [uploads, setUploads] = useState(0)
  const upload = useCallback((step: 1 | -1) => setUploads((n) => n + step), [])
  const step = (move: typeof undo<Section[]>) => {
    setState(move)
    setEpoch((n) => n + 1)
  }

  const add = (columns: number) => {
    const next = addSection(sections, columns)
    const added = next.find((s) => !sections.includes(s))!
    change(() => next)
    setSelection({ section: added.id })
    setShow({ id: added.id, at: Date.now() })
  }

  const publish = async () => {
    setPublishing(true)
    locked.current = true
    try {
      await save(sections)
      await publishLayout(saver.revision())
      setPublished(sections)
      toast({ message: 'Publié : les visiteurs voient cette page' })
      // La page est en ligne même si la liste des versions ne revient pas
      getLayoutDraft()
        .then((draft) => setVersions(draft.versions))
        .catch(() => {})
    } catch (error) {
      toast({ tone: 'error', message: error instanceof Error ? error.message : 'Non publié. Réessayez.' })
    } finally {
      setPublishing(false)
      locked.current = false
    }
  }

  const restore = async (choice: string) => {
    if (!choice) return
    try {
      const restored = choice === 'origin' ? DEFAULT_SECTIONS : parseLayout((await getLayoutVersion(Number(choice))).layout)
      change(() => restored)
      setEpoch((n) => n + 1)
      toast({ message: 'Reprise dans le brouillon. Publiez pour la mettre en ligne.' })
    } catch {
      toast({ tone: 'error', message: 'Version introuvable.' })
    }
  }

  const draftDiffers = !same(sections, published)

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
          Terminer
        </Link>
        <p className="mr-auto pl-2 text-sm font-semibold text-ink">
          Composer l’accueil
          <span role="status" className="block text-xs font-normal text-ink-muted">
            {status === 'saving' ? 'Enregistrement…' : status === 'failed' ? 'Brouillon non enregistré' : draftDiffers ? 'Brouillon enregistré, pas encore publié' : 'En ligne'}
          </span>
        </p>
        <button type="button" className="admin-icon-button disabled:opacity-30" disabled={publishing || !state.past.length} onClick={() => step(undo)} aria-label="Annuler" title="Annuler">
          <Undo2 className="h-5 w-5" aria-hidden="true" />
        </button>
        <button type="button" className="admin-icon-button disabled:opacity-30" disabled={publishing || !state.future.length} onClick={() => step(redo)} aria-label="Rétablir" title="Rétablir">
          <Redo2 className="h-5 w-5" aria-hidden="true" />
        </button>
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
        <select disabled={publishing} aria-label="Reprendre une version" className="admin-field !w-auto" value="" onChange={(e) => restore(e.target.value)}>
          <option value="">Versions…</option>
          {versions.map((version) => (
            <option key={version.id} value={version.id}>
              {new Date(version.publishedAt).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' })} · {version.author}
            </option>
          ))}
          <option value="origin">Page d’origine</option>
        </select>
        <Button type="button" isLoading={publishing} disabled={!draftDiffers || uploads > 0} onClick={publish}>
          Publier
        </Button>
      </header>

      {problem && (
        <div role="alert" className="flex items-center gap-3 bg-terracotta-50 px-4 py-2 text-sm text-ink">
          <span className="flex-1">{problem.message}</span>
          {problem.status === 401 && (
            // Dans un autre onglet : les changements d'ici restent à l'écran
            <a href="/admin" target="_blank" rel="noreferrer" className="flex min-h-11 items-center font-semibold text-ocean-700 underline">
              Se reconnecter
            </a>
          )}
          <button
            type="button"
            onClick={problem.status === 409 ? onReload : () => save(sections).catch(() => {})}
            className="min-h-11 font-semibold text-ocean-700 underline"
          >
            {problem.status === 409 ? 'Recharger le brouillon' : 'Réessayer'}
          </button>
        </div>
      )}

      <div className="flex min-h-0 flex-1">
        {/* Sur un petit écran, les réglages prennent la place de la liste */}
        <aside className={`w-80 shrink-0 overflow-y-auto border-r border-sand-300 bg-sand-50 p-3 ${selected ? 'hidden xl:block' : ''}`}>
          <h2 className="mb-2 text-sm font-semibold text-ink-muted">Sections, de haut en bas</h2>
          <fieldset disabled={publishing} className="min-w-0">
            <SectionList
              sections={sections}
              selected={selected?.id}
              onChange={(next) => change(() => next)}
              onShow={(id) => {
                setShow({ id, at: Date.now() })
                setSelection(sections.some((s) => s.id === id && isFree(s)) ? { section: id } : null)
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
          <p className="mt-3 text-sm text-ink-muted">
            Glissez une section pour la déplacer. Les textes et photos des sections du site se changent dans{' '}
            <Link to="/admin/contenu" className="text-ocean-700 underline">
              Modifier le site
            </Link>
            .
          </p>
        </aside>
        <main className="flex min-w-0 flex-1 flex-col p-4">
          <PreviewFrame sections={sections} phone={phone} show={show} selected={selection?.element ?? selected?.id ?? null} onPick={pick} />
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
    </div>
  )
}
