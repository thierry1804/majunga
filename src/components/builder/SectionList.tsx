import { DndContext, DragEndEvent, KeyboardSensor, PointerSensor, closestCenter, useSensor, useSensors } from '@dnd-kit/core'
import { SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { ArrowDown, ArrowUp, Eye, EyeOff, GripVertical } from 'lucide-react'
import { sectionIcon } from '../layout/sectionIcons'
import { Section, SectionId, canHide, isFree, labelOf, move, toggle } from '../../layout/layout'

interface Props {
  sections: Section[]
  onChange: (next: Section[]) => void
  onShow: (id: SectionId) => void
  selected?: string
}

function Item({ section, index, sections, onChange, onShow, selected }: Props & { section: Section; index: number }) {
  const label = labelOf(section)
  const Icon = sectionIcon(section.id)
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id: section.id })

  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform && { ...transform, x: 0 }), transition }}
      className={`relative flex items-center gap-1 rounded-lg border bg-white p-1 ${
        isDragging ? 'z-10 border-ocean-600 shadow-elevated' : selected === section.id ? 'border-ocean-600 ring-1 ring-ocean-600' : 'border-sand-300'
      }`}
    >
      <button
        type="button"
        ref={setActivatorNodeRef}
        {...attributes}
        {...listeners}
        aria-label={`Déplacer la section ${label}`}
        className="admin-icon-button cursor-grab touch-none active:cursor-grabbing"
      >
        <GripVertical className="h-5 w-5" aria-hidden="true" />
      </button>
      <button
        type="button"
        onClick={() => onShow(section.id)}
        aria-current={selected === section.id || undefined}
        className="flex min-h-11 min-w-0 flex-1 items-center gap-1.5 break-words text-left text-sm font-medium text-ink"
      >
        <Icon className="h-4 w-4 shrink-0 text-ink-muted" aria-hidden="true" />
        <span className="min-w-0">
        <span className={section.hidden ? 'text-ink-muted line-through' : ''}>{label}</span>
        {(section.hidden || section.style?.hide || isFree(section)) && (
          <span className="block text-xs font-normal text-ink-muted">
            {section.hidden
              ? 'Masquée'
              : section.style?.hide
                ? `Pas sur ${section.style.hide === 'phone' ? 'téléphone' : 'ordinateur'}`
                : isFree(section) && `Section libre · ${section.columns.length} col.`}
          </span>
        )}
        </span>
      </button>
      <button type="button" className="admin-icon-button disabled:opacity-30" disabled={index === 0} onClick={() => onChange(move(sections, index, index - 1))} aria-label={`Monter ${label}`}>
        <ArrowUp className="h-4 w-4" aria-hidden="true" />
      </button>
      <button type="button" className="admin-icon-button disabled:opacity-30" disabled={index === sections.length - 1} onClick={() => onChange(move(sections, index, index + 1))} aria-label={`Descendre ${label}`}>
        <ArrowDown className="h-4 w-4" aria-hidden="true" />
      </button>
      <button
        type="button"
        className="admin-icon-button disabled:opacity-30"
        disabled={!canHide(section.id)}
        title={canHide(section.id) ? undefined : 'La réservation reste toujours affichée'}
        aria-pressed={section.hidden}
        aria-label={`Masquer ${label}`}
        onClick={() => onChange(toggle(sections, section.id))}
      >
        {section.hidden ? <EyeOff className="h-4 w-4" aria-hidden="true" /> : <Eye className="h-4 w-4" aria-hidden="true" />}
      </button>
    </li>
  )
}

export default function SectionList(props: Props) {
  const { sections, onChange } = props
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )
  const name = (id: string | number) => {
    const section = sections.find((s) => s.id === id)
    return section ? labelOf(section) : ''
  }

  const drop = ({ active, over }: DragEndEvent) => {
    if (!over) return
    const from = sections.findIndex((s) => s.id === active.id)
    onChange(move(sections, from, sections.findIndex((s) => s.id === over.id)))
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragEnd={drop}
      accessibility={{
        screenReaderInstructions: { draggable: 'Espace pour saisir la section, flèches pour la déplacer, Espace pour la poser, Échap pour annuler.' },
        announcements: {
          onDragStart: ({ active }) => `Section ${name(active.id)} saisie.`,
          onDragOver: ({ active, over }) => (over ? `${name(active.id)} à la place de ${name(over.id)}.` : undefined),
          onDragEnd: ({ active }) => `Section ${name(active.id)} posée.`,
          onDragCancel: ({ active }) => `Déplacement de ${name(active.id)} annulé.`,
        },
      }}
    >
      <SortableContext items={sections.map((s) => s.id)} strategy={verticalListSortingStrategy}>
        <ol className="space-y-2">
          {sections.map((section, index) => (
            <Item key={section.id} section={section} index={index} {...props} />
          ))}
        </ol>
      </SortableContext>
    </DndContext>
  )
}
