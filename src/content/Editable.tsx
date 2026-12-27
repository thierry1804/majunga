import { KeyboardEvent, MouseEvent, ReactNode, createContext, useContext } from 'react'
import { FIELDS } from './content'

/** Présent seulement en mode « Modifier le site ». */
export const EditContext = createContext<((key: string) => void) | null>(null)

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
