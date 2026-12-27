import { DndContext, DragEndEvent, KeyboardSensor, PointerSensor, closestCenter, useSensor, useSensors } from '@dnd-kit/core'
import { SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { ArrowDown, ArrowUp, Eye, EyeOff, GripVertical } from 'lucide-react'
import { SECTIONS, Section, SectionId, canHide, move, toggle } from '../../layout/layout'

interface Props {
  sections: Section[]
  onChange: (next: Section[]) => void
  onShow: (id: SectionId) => void
}

function Item({ section, index, sections, onChange, onShow }: Props & { section: Section; index: number }) {
  const { label } = SECTIONS[section.id]
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id: section.id })

  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform && { ...transform, x: 0 }), transition }}
      className={`relative flex items-center gap-1 rounded-lg border bg-white p-1 ${
        isDragging ? 'z-10 border-ocean-600 shadow-elevated' : 'border-sand-300'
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
      <button type="button" onClick={() => onShow(section.id)} className="min-h-11 min-w-0 flex-1 text-left text-sm font-medium text-ink">
        <span className={section.hidden ? 'text-ink-muted line-through' : ''}>{label}</span>
        {section.hidden && <span className="block text-xs text-ink-muted">Masquée</span>}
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
  const name = (id: string | number) => SECTIONS[id as SectionId].label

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
