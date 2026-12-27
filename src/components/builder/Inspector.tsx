import { ChangeEvent, useState } from 'react'
import { DndContext, DragEndEvent, KeyboardSensor, PointerSensor, closestCorners, useDroppable, useSensor, useSensors } from '@dnd-kit/core'
import { SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Copy, GripVertical, ImagePlus, Trash2, X } from 'lucide-react'
import { getImageUrl, uploadImage } from '../../api/madabookingApi'
import { photoProblem, safeLink } from '../../content/content'
import { preparePhoto } from '../../content/preparePhoto'
import {
  ANCHORS,
  ELEMENTS,
  Element,
  ElementType,
  FreeSection,
  LIMITS,
  Locale,
  Section,
  Texts,
  addElement,
  canSetColumns,
  anchorOf,
  duplicate,
  duplicateElement,
  isLink,
  moveColumn,
  moveElement,
  newElement,
  removeElement,
  removeSection,
  setColumns,
  textIn,
  updateElement,
} from '../../layout/layout'
import RichEditor from '../content/RichEditor'

export interface Selection {
  section: string
  element?: string
}

interface Props {
  sections: Section[]
  section: FreeSection
  element?: Element
  /** Change après Annuler / Rétablir : l'éditeur de texte doit se recharger. */
  epoch: number
  readOnly: boolean
  onChange: (update: (sections: Section[]) => Section[], tag?: string) => void
  onSelect: (selection: Selection | null) => void
  /** +1 au début d'un envoi de photo, -1 à la fin : on ne publie pas entre les deux. */
  onUpload: (step: 1 | -1) => void
}

const LANGUAGES: Record<Locale, string> = { fr: 'Français', en: 'English', it: 'Italiano' }
const secondary = 'flex min-h-11 items-center gap-2 rounded-lg border border-sand-300 bg-white px-3 text-sm font-medium text-ink disabled:opacity-40'
const choice = (on: boolean) =>
  `min-h-11 flex-1 rounded-lg border px-3 text-sm font-semibold ${on ? 'border-ocean-600 bg-ocean-600 text-sand-50' : 'border-sand-300 bg-white text-ink'}`

/** Un aperçu du contenu, pour reconnaître l'élément dans la liste. */
function excerpt(e: Element) {
  if (e.type === 'title') return textIn(e.text, 'fr')
  if (e.type === 'button') return textIn(e.label, 'fr')
  if (e.type === 'text') return textIn(e.html, 'fr').replace(/<[^>]*>/g, ' ')
  if (e.type === 'image') return textIn(e.alt, 'fr') || e.file
  return ''
}

function Row({ element, column, index, last, onChange, onSelect, section }: Props & { element: Element; column: number; index: number; last: boolean }) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id: element.id })
  const name = ELEMENTS[element.type]

  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={`relative flex items-center gap-1 rounded-lg border bg-white p-1 ${isDragging ? 'z-10 border-ocean-600 shadow-elevated' : 'border-sand-300'}`}
    >
      <button
        type="button"
        ref={setActivatorNodeRef}
        {...attributes}
        {...listeners}
        aria-label={`Déplacer l’élément ${name}`}
        className="admin-icon-button cursor-grab touch-none"
      >
        <GripVertical className="h-5 w-5" aria-hidden="true" />
      </button>
      <button type="button" onClick={() => onSelect({ section: section.id, element: element.id })} className="min-h-11 min-w-0 flex-1 text-left text-sm font-medium text-ink">
        {name}
        <span className="block truncate text-xs font-normal text-ink-muted">{excerpt(element)}</span>
      </button>
      <button type="button" className="admin-icon-button disabled:opacity-30" disabled={index === 0} onClick={() => onChange((s) => moveElement(s, element.id, column, index - 1))} aria-label={`Monter ${name}`}>
        <ArrowUp className="h-4 w-4" aria-hidden="true" />
      </button>
      <button type="button" className="admin-icon-button disabled:opacity-30" disabled={last} onClick={() => onChange((s) => moveElement(s, element.id, column, index + 1))} aria-label={`Descendre ${name}`}>
        <ArrowDown className="h-4 w-4" aria-hidden="true" />
      </button>
      <button type="button" className="admin-icon-button" onClick={() => onChange((s) => removeElement(s, element.id))} aria-label={`Supprimer ${name}`}>
        <Trash2 className="h-4 w-4" aria-hidden="true" />
      </button>
    </li>
  )
}

function Column(props: Props & { column: number }) {
  const { section, column, onChange, onSelect } = props
  const elements = section.columns[column]
  const many = section.columns.length > 1
  const { setNodeRef, isOver } = useDroppable({ id: `column-${column}` })

  const add = (type: ElementType) => {
    const element = newElement(type)
    onChange((s) => addElement(s, section.id, column, element))
    if (type !== 'divider') onSelect({ section: section.id, element: element.id })
  }

  return (
    <div>
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-ink-muted">Colonne {column + 1}</h3>
        {many && (
          <div className="flex">
            <button type="button" className="admin-icon-button disabled:opacity-30" disabled={column === 0} onClick={() => onChange((s) => moveColumn(s, section.id, column, -1))} aria-label={`Colonne ${column + 1} vers la gauche`}>
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            </button>
            <button type="button" className="admin-icon-button disabled:opacity-30" disabled={column === section.columns.length - 1} onClick={() => onChange((s) => moveColumn(s, section.id, column, 1))} aria-label={`Colonne ${column + 1} vers la droite`}>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        )}
      </div>
      <SortableContext items={elements.map((e) => e.id)} strategy={verticalListSortingStrategy}>
        <ol ref={setNodeRef} className={`min-h-3 space-y-2 rounded-lg ${isOver ? 'bg-ocean-50' : ''}`}>
          {elements.map((element, index) => (
            <Row key={element.id} {...props} element={element} column={column} index={index} last={index === elements.length - 1} />
          ))}
        </ol>
      </SortableContext>
      <select
        className="admin-field mt-2"
        value=""
        disabled={elements.length >= LIMITS.elements}
        aria-label={`Ajouter un élément dans la colonne ${column + 1}`}
        onChange={(e) => e.target.value && add(e.target.value as ElementType)}
      >
        <option value="">Ajouter un élément…</option>
        {Object.entries(ELEMENTS).map(([type, label]) => (
          <option key={type} value={type}>
            {label}
          </option>
        ))}
      </select>
    </div>
  )
}

function SectionSettings(props: Props) {
  const { sections, section, onChange, onSelect } = props
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )
  const full = sections.filter((s) => 'columns' in s).length >= LIMITS.sections

  /** Ce qu'un lecteur d'écran annonce : un nom, pas un identifiant. */
  const name = (id: string | number) => {
    const element = section.columns.flat().find((e) => e.id === id)
    return element ? `${ELEMENTS[element.type]} ${excerpt(element)}`.trim() : `colonne ${Number(String(id).replace('column-', '')) + 1}`
  }

  const drop = ({ active, over }: DragEndEvent) => {
    if (!over) return
    const target = String(over.id)
    let column = section.columns.findIndex((c) => c.some((e) => e.id === target))
    let index = column < 0 ? 0 : section.columns[column].findIndex((e) => e.id === target)
    if (column < 0) {
      column = Number(target.replace('column-', ''))
      index = section.columns[column]?.length ?? 0
    }
    onChange((s) => moveElement(s, String(active.id), column, index))
  }

  return (
    <div className="space-y-4">
      <div role="group" aria-label="Nombre de colonnes">
        <p className="field-label mb-1">Colonnes</p>
        <div className="flex gap-1">
          {[1, 2, 3, 4].map((count) => (
            <button
              key={count}
              type="button"
              disabled={!canSetColumns(section, count)}
              aria-pressed={section.columns.length === count}
              onClick={() => onChange((s) => setColumns(s, section.id, count))}
              className={`${choice(section.columns.length === count)} disabled:opacity-40`}
            >
              {count}
            </button>
          ))}
        </div>
        {[1, 2, 3].some((count) => !canSetColumns(section, count)) && (
          <p className="mt-1 text-xs text-ink-muted">Une colonne tient {LIMITS.elements} éléments : retirez-en pour en réunir davantage.</p>
        )}
      </div>
      <DndContext
        sensors={sensors}
        collisionDetection={closestCorners}
        onDragEnd={drop}
        accessibility={{
          screenReaderInstructions: { draggable: 'Espace pour saisir l’élément, flèches pour le déplacer, Espace pour le poser, Échap pour annuler.' },
          announcements: {
            onDragStart: ({ active }) => `${name(active.id)} saisi.`,
            onDragOver: ({ active, over }) => (over ? `${name(active.id)} sur ${name(over.id)}.` : undefined),
            onDragEnd: ({ active }) => `${name(active.id)} posé.`,
            onDragCancel: ({ active }) => `Déplacement de ${name(active.id)} annulé.`,
          },
        }}
      >
        {section.columns.map((_, column) => (
          <Column key={column} {...props} column={column} />
        ))}
      </DndContext>
      <div className="flex flex-wrap gap-2 border-t border-sand-300 pt-3">
        <button type="button" className={secondary} disabled={full} onClick={() => onChange((s) => duplicate(s, section.id))}>
          <Copy className="h-4 w-4" aria-hidden="true" />
          Dupliquer la section
        </button>
        <button
          type="button"
          className={secondary}
          onClick={() => {
            onChange((s) => removeSection(s, section.id))
            onSelect(null)
          }}
        >
          <Trash2 className="h-4 w-4" aria-hidden="true" />
          Supprimer la section
        </button>
      </div>
    </div>
  )
}

/** Choix de l'adresse d'un bouton. Une saisie incomplète n'est pas enregistrée. */
function LinkField({ link, sections, onLink }: { link: string; sections: Section[]; onLink: (link: string) => void }) {
  const known = link in ANCHORS
  const [other, setOther] = useState(!known && link !== '')
  const [typed, setTyped] = useState(known ? '' : link)
  const bad = typed.trim() !== '' && (!safeLink(typed) || !isLink(safeLink(typed)))
  const hidden = known && sections.some((s) => s.hidden && `#${anchorOf(s.id)}` === link)

  return (
    <div className="space-y-2">
      <label className="field-label">
        Le bouton mène à
        <select
          className="admin-field mt-1"
          value={other ? 'other' : link}
          onChange={(e) => {
            const value = e.target.value
            setOther(value === 'other')
            setTyped('')
            onLink(value === 'other' ? '' : value)
          }}
        >
          {!other && !known && <option value="">Choisir…</option>}
          {Object.entries(ANCHORS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
          <option value="other">Une autre adresse</option>
        </select>
      </label>
      {other && (
        <label className="field-label">
          Adresse (site, e-mail ou « tel: »)
          <input
            className="admin-field mt-1"
            value={typed}
            onChange={(e) => {
              setTyped(e.target.value)
              const next = safeLink(e.target.value)
              onLink(isLink(next) ? next : '')
            }}
          />
        </label>
      )}
      {bad && <p role="alert" className="text-sm text-terracotta-600">Adresse non reconnue.</p>}
      {hidden && <p className="text-sm text-terracotta-600">Cette section est masquée : le bouton n’apparaîtra pas.</p>}
    </div>
  )
}

function ImageField({ file, onFile, onUpload }: { file: string; onFile: (file: string) => void; onUpload: Props['onUpload'] }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const pick = async (e: ChangeEvent<HTMLInputElement>) => {
    const input = e.target
    const chosen = input.files?.[0]
    input.value = ''
    if (!chosen) return
    const problem = photoProblem(chosen)
    if (problem) return setError(problem)
    setError('')
    setBusy(true)
    onUpload(1)
    try {
      onFile((await uploadImage(await preparePhoto(chosen))).filename)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Photo non envoyée. Réessayez.')
    } finally {
      setBusy(false)
      onUpload(-1)
    }
  }

  return (
    <div className="space-y-2">
      {file && <img src={getImageUrl(file)} alt="Image choisie" className="w-full rounded-lg border border-sand-300" />}
      <label className={`flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-lg bg-ocean-600 px-4 font-medium text-sand-50 focus-within:ring-2 focus-within:ring-ocean-500 focus-within:ring-offset-2 ${busy ? 'pointer-events-none opacity-60' : ''}`}>
        <ImagePlus className="h-5 w-5" aria-hidden="true" />
        {busy ? 'Envoi en cours…' : file ? 'Remplacer' : 'Choisir une image'}
        <input type="file" accept="image/*" className="sr-only" disabled={busy} onChange={pick} />
      </label>
      {error && <p role="alert" className="rounded-lg bg-terracotta-50 p-3 text-sm text-ink">{error}</p>}
    </div>
  )
}

function ElementSettings({ element, sections, epoch, readOnly, onChange, onSelect, onUpload, section }: Props & { element: Element }) {
  const [locale, setLocale] = useState<Locale>('fr')
  const [tooLong, setTooLong] = useState(false)
  const patch = (value: object, tag?: string) => onChange((s) => updateElement(s, element.id, value), tag)
  const write = (field: 'text' | 'html' | 'alt' | 'label', current: Texts, value: string) =>
    patch({ [field]: { ...current, [locale]: value } }, `${element.id}-${field}-${locale}`)
  const translated = element.type === 'title' || element.type === 'text' || element.type === 'image' || element.type === 'button'

  const line = (field: 'text' | 'alt' | 'label', current: Texts, label: string) => (
    <label className="field-label">
      {label}
      <input className="admin-field mt-1" maxLength={LIMITS.line} value={current[locale] ?? ''} onChange={(e) => write(field, current, e.target.value)} />
    </label>
  )

  return (
    <div className="space-y-4">
      {element.type === 'image' && <ImageField file={element.file} onFile={(file) => patch({ file })} onUpload={onUpload} />}
      {translated && (
        <div>
          <div className="flex gap-1" role="group" aria-label="Langue">
            {(Object.keys(LANGUAGES) as Locale[]).map((l) => (
              <button key={l} type="button" aria-pressed={locale === l} onClick={() => setLocale(l)} className={choice(locale === l)}>
                {LANGUAGES[l]}
              </button>
            ))}
          </div>
          {locale !== 'fr' && <p className="mt-1 text-xs text-ink-muted">Laissé vide, le français s’affiche.</p>}
        </div>
      )}
      {element.type === 'title' && (
        <>
          {line('text', element.text, 'Titre')}
          <div className="flex gap-1" role="group" aria-label="Taille">
            {(['large', 'small'] as const).map((size) => (
              <button key={size} type="button" aria-pressed={element.size === size} onClick={() => patch({ size })} className={choice(element.size === size)}>
                {size === 'large' ? 'Grand' : 'Petit'}
              </button>
            ))}
          </div>
        </>
      )}
      {element.type === 'text' && (
        <>
          <RichEditor
            key={`${element.id}-${locale}-${epoch}`}
            html={element.html[locale] ?? ''}
            label={`Texte, ${LANGUAGES[locale]}`}
            readOnly={readOnly}
            onChange={(html) => {
              setTooLong(html.length > LIMITS.html)
              if (html.length <= LIMITS.html) write('html', element.html, html)
            }}
          />
          {tooLong && (
            <p role="alert" className="text-sm text-terracotta-600">
              Texte trop long : la suite n’est pas enregistrée. Répartissez-le entre plusieurs éléments « Texte ».
            </p>
          )}
        </>
      )}
      {element.type === 'image' && line('alt', element.alt, 'Description de l’image (lue aux malvoyants)')}
      {element.type === 'button' && (
        <>
          {line('label', element.label, 'Texte du bouton')}
          <LinkField key={`${element.id}-${epoch}`} link={element.link} sections={sections} onLink={(link) => patch({ link }, `${element.id}-link`)} />
        </>
      )}
      {element.type === 'spacer' && (
        <div className="flex gap-1" role="group" aria-label="Hauteur">
          {(['s', 'm', 'l'] as const).map((size) => (
            <button key={size} type="button" aria-pressed={element.size === size} onClick={() => patch({ size })} className={choice(element.size === size)}>
              {{ s: 'Petit', m: 'Moyen', l: 'Grand' }[size]}
            </button>
          ))}
        </div>
      )}
      <div className="flex flex-wrap gap-2 border-t border-sand-300 pt-3">
        <button type="button" className={secondary} onClick={() => onChange((s) => duplicateElement(s, element.id))}>
          <Copy className="h-4 w-4" aria-hidden="true" />
          Dupliquer
        </button>
        <button
          type="button"
          className={secondary}
          onClick={() => {
            onChange((s) => removeElement(s, element.id))
            onSelect({ section: section.id })
          }}
        >
          <Trash2 className="h-4 w-4" aria-hidden="true" />
          Supprimer
        </button>
      </div>
    </div>
  )
}

/** Panneau de droite : la section libre choisie, ou l'un de ses éléments. */
export default function Inspector(props: Props) {
  const { element, section, readOnly, onSelect } = props

  return (
    <aside aria-label="Réglages" className="w-80 shrink-0 overflow-y-auto border-l border-sand-300 bg-sand-50 p-3 xl:w-96">
      <div className="mb-3 flex items-center gap-2">
        {element && (
          <button type="button" className="admin-icon-button" onClick={() => onSelect({ section: section.id })} aria-label="Retour à la section">
            <ArrowLeft className="h-5 w-5" aria-hidden="true" />
          </button>
        )}
        <h2 className="flex-1 text-sm font-semibold text-ink">{element ? ELEMENTS[element.type] : 'Section libre'}</h2>
        <button type="button" className="admin-icon-button" onClick={() => onSelect(null)} aria-label="Fermer les réglages">
          <X className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>
      <fieldset disabled={readOnly} className="min-w-0">
        {element ? <ElementSettings key={element.id} {...props} element={element} /> : <SectionSettings {...props} />}
      </fieldset>
    </aside>
  )
}
