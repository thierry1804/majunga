import { KeyboardEvent, MouseEvent, ReactNode, createContext, useContext } from 'react'
import { ImagePlus } from 'lucide-react'
import { FIELDS } from './content'

/** Présent seulement en mode « Modifier le site ». */
export const EditContext = createContext<((key: string) => void) | null>(null)

/** Bouton posé sur une photo, visible seulement en mode édition. */
export function EditablePhoto({ k, className }: { k: string; className: string }) {
  const edit = useContext(EditContext)
  if (!edit) return null

  return (
    <button
      type="button"
      data-edit-ui
      onClick={() => edit(k)}
      aria-label={`Modifier : ${FIELDS[k].label}`}
      className={`absolute z-20 inline-flex min-h-11 items-center gap-2 rounded-lg bg-white px-3 text-sm font-semibold text-ink shadow-elevated ${className}`}
    >
      <ImagePlus className="h-4 w-4" aria-hidden="true" />
      Photo
    </button>
  )
}

/** Sur le site public, ne change rien. En mode édition, entoure le texte et ouvre sa saisie. */
export default function Editable({ k, children }: { k: string; children: ReactNode }) {
  const edit = useContext(EditContext)
  if (!edit) return <>{children}</>

  const open = (e: MouseEvent | KeyboardEvent) => {
    e.preventDefault()
    e.stopPropagation()
    edit(k)
  }

  return (
    <span
      role="button"
      tabIndex={0}
      className="content-editable"
      aria-label={`Modifier : ${FIELDS[k].label}`}
      onClick={open}
      onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && open(e)}
    >
      {children}
    </span>
  )
}
