import { ChangeEvent, useState } from 'react'
import { DndContext, DragEndEvent, KeyboardSensor, PointerSensor, closestCorners, useDroppable, useSensor, useSensors } from '@dnd-kit/core'
import { SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Copy, GripVertical, ImagePlus, Trash2, X, Heading, AlignLeft, Image as ImageIcon, MousePointerClick, MoveVertical, Minus } from 'lucide-react';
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
  ALLOWED,
  INK,
  Style,
  addElement,
  canSetColumns,
  anchorOf,
  isFree,
  labelOf,
  lowContrast,
  restyle,
  tooClose,
  underVeil,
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
import { ColourField, Steps, Warning, choice } from './StyleControls'

export interface Selection {
  section: string
  element?: string
}

interface Props {
  sections: Section[]
  section: Section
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
const ELEMENT_ICONS = { title: Heading, text: AlignLeft, image: ImageIcon, button: MousePointerClick, spacer: MoveVertical, divider: Minus }
const secondary = 'flex min-h-11 items-center gap-2 rounded-lg border border-sand-300 bg-white px-3 text-sm font-medium text-ink disabled:opacity-40'

/** Un aperçu du contenu, pour reconnaître l'élément dans la liste. */
function excerpt(e: Element) {
  if (e.type === 'title') return textIn(e.text, 'fr')
  if (e.type === 'button') return textIn(e.label, 'fr')
  if (e.type === 'text') return textIn(e.html, 'fr').replace(/<[^>]*>/g, ' ')
  if (e.type === 'image') return textIn(e.alt, 'fr') || e.file
  return ''
}

type FreeProps = Props & { section: FreeSection }

function Row({ element, column, index, last, onChange, onSelect, section }: FreeProps & { element: Element; column: number; index: number; last: boolean }) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id: element.id })
  const name = ELEMENTS[element.type]
  const Icon = ELEMENT_ICONS[element.type]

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
        <Icon className="mr-1.5 inline h-4 w-4 shrink-0 align-[-0.15em]" aria-hidden="true" />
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

function Column(props: FreeProps & { column: number }) {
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

function SectionSettings(props: FreeProps) {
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
      <Appearance {...props} />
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

/** Fond, marges et appareils d'une section. */
function Appearance({ section, onChange, onUpload }: Props) {
  const target = isFree(section) ? 'free' : section.id === 'hero' || section.id === 'booking' ? section.id : 'block'
  const has = (key: keyof Style) => ALLOWED[target].keys.includes(key)
  const style = section.style ?? {}
  const set = (patch: Style, tag?: string) => onChange((s) => restyle(s, section.id, patch), tag && `${section.id}-${tag}`)
  const text = style.color ?? (style.image ? '#ffffff' : INK)
  // Les blocs du site écrivent aussi en encre claire : c'est elle qu'on vérifie
  const unreadable = isFree(section)
    ? !!(style.bg || style.color || style.image) && lowContrast(text, style.image ? underVeil(text) : (style.bg ?? '#ffffff'))
    : !!style.bg && lowContrast('#5c5349', style.bg)

  return (
    <div className="space-y-4 border-t border-sand-300 pt-3">
      <h3 className="text-sm font-semibold text-ink-muted">Apparence</h3>
      {has('bg') && <ColourField label="Couleur de fond" value={style.bg} onChange={(bg, dragging) => set({ bg }, dragging ? 'bg' : undefined)} />}
      {has('color') && <ColourField label="Couleur du texte" value={style.color} onChange={(color, dragging) => set({ color }, dragging ? 'color' : undefined)} />}
      {unreadable && <Warning>{isFree(section) ? 'Le texte se lit mal sur ce fond.' : 'Les textes de ce bloc restent foncés : ils se lisent mal sur ce fond.'}</Warning>}
      {has('image') && (
        <div>
          <p className="field-label mb-1">Image de fond</p>
          <ImageField file={style.image ?? ''} onFile={(image) => set({ image })} onUpload={onUpload} onRemove={() => set({ image: undefined })} />
          {style.image && <p className="mt-1 text-xs text-ink-muted">Un voile est ajouté pour que le texte reste lisible.</p>}
        </div>
      )}
      {has('space') && (
        <Steps
          label="Marges en haut et en bas"
          value={style.space}
          options={[['none', 'Aucune'], ['s', 'Petites'], [undefined, 'D’origine'], ['l', 'Grandes'], ['xl', 'Très grandes']]}
          onChange={(space) => set({ space })}
        />
      )}
      {has('hide') ? (
        <Steps
          label="Visible"
          value={style.hide}
          options={[[undefined, 'Partout'], ['phone', 'Pas sur téléphone'], ['desktop', 'Pas sur ordinateur']]}
          onChange={(hide) => set({ hide })}
        />
      ) : (
        <p className="text-xs text-ink-muted">La réservation reste affichée sur tous les appareils.</p>
      )}
    </div>
  )
}

/** Couleur, police, alignement et taille d'un élément. */
function ElementAppearance({ element, section, onChange }: Props & { element: Element }) {
  const allowed = ALLOWED[element.type]
  if (!allowed) return null
  const has = (key: keyof Style) => allowed.keys.includes(key)
  const style = element.style ?? {}
  const set = (patch: Style, tag?: string) => onChange((s) => restyle(s, element.id, patch), tag && `${element.id}-${tag}`)
  const sectionText = section.style?.color ?? (section.style?.image ? '#ffffff' : INK)
  const background = section.style?.image ? underVeil(sectionText) : (section.style?.bg ?? '#ffffff')
  const written = element.type === 'title' || element.type === 'text'
  const unreadable = written && !!(style.color || section.style?.image) && lowContrast(style.color ?? sectionText, background)
  // Sur une image, le fond sous le bouton varie : on ne juge pas
  const blends = element.type === 'button' && !section.style?.image && tooClose(style.color ?? '#145555', background)
  const sizes: [Style['size'], string][] =
    element.type === 'text'
      ? [['s', 'Petit'], [undefined, 'Normal'], ['l', 'Grand']]
      : element.type === 'image'
        ? [['s', 'Un tiers'], ['m', 'Deux tiers'], [undefined, 'Pleine']]
        : [[undefined, 'Normal'], ['l', 'Grand']]

  return (
    <div className="space-y-4 border-t border-sand-300 pt-3">
      <h3 className="text-sm font-semibold text-ink-muted">Apparence</h3>
      {has('color') && (
        <ColourField
          label={element.type === 'button' ? 'Couleur du bouton' : 'Couleur du texte'}
          value={style.color}
          onChange={(color, dragging) => set({ color }, dragging ? 'color' : undefined)}
        />
      )}
      {unreadable && <Warning>Le texte se lit mal sur ce fond.</Warning>}
      {blends && <Warning>Le bouton se distingue mal du fond.</Warning>}
      {has('font') && (
        <Steps label="Police" value={style.font} options={[[undefined, 'D’origine'], ['display', 'Fraunces'], ['sans', 'DM Sans']]} onChange={(font) => set({ font })} />
      )}
      {has('align') && (
        <Steps label="Alignement" value={style.align} options={[[undefined, 'Gauche'], ['center', 'Centre'], ['right', 'Droite']]} onChange={(align) => set({ align })} />
      )}
      {has('size') && <Steps label="Taille" value={style.size} options={sizes} onChange={(size) => set({ size })} />}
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

function ImageField({ file, onFile, onUpload, onRemove }: { file: string; onFile: (file: string) => void; onUpload: Props['onUpload']; onRemove?: () => void }) {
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
      {onRemove && file && (
        <button type="button" onClick={onRemove} className={secondary}>
          <Trash2 className="h-4 w-4" aria-hidden="true" />
          Retirer l’image
        </button>
      )}
      {error && <p role="alert" className="rounded-lg bg-terracotta-50 p-3 text-sm text-ink">{error}</p>}
    </div>
  )
}

function ElementSettings(props: Props & { element: Element }) {
  const { element, sections, epoch, readOnly, onChange, onSelect, onUpload, section } = props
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
            {(['xl', 'large', 'small'] as const).map((size) => (
              <button key={size} type="button" aria-pressed={element.size === size} onClick={() => patch({ size })} className={choice(element.size === size)}>
                {{ xl: 'Très grand', large: 'Grand', small: 'Petit' }[size]}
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
      <ElementAppearance {...props} />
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

/** Panneau de droite : la section choisie, ou l'un des éléments d'une section libre. */
export default function Inspector(props: Props) {
  const { element, section, readOnly, onSelect } = props

  return (
    <aside aria-label="Réglages" className="relative w-80 shrink-0 overflow-y-auto border-l border-sand-300 bg-sand-50 p-3 xl:w-96">
      <div className="mb-3 flex items-center gap-2">
        {element && (
          <button type="button" className="admin-icon-button" onClick={() => onSelect({ section: section.id })} aria-label="Retour à la section">
            <ArrowLeft className="h-5 w-5" aria-hidden="true" />
          </button>
        )}
        <h2 className="flex-1 text-sm font-semibold text-ink">{element ? ELEMENTS[element.type] : isFree(section) ? 'Section libre' : labelOf(section)}</h2>
        <button type="button" className="admin-icon-button" onClick={() => onSelect(null)} aria-label="Fermer les réglages">
          <X className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>
      <fieldset disabled={readOnly} className="min-w-0">
        {element ? (
          <ElementSettings key={element.id} {...props} element={element} />
        ) : isFree(section) ? (
          <SectionSettings key={section.id} {...props} section={section} />
        ) : (
          <Appearance {...props} />
        )}
      </fieldset>
    </aside>
  )
}
