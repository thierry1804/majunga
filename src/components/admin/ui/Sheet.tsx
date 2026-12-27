import { PointerEvent, ReactNode, useEffect, useRef, useState } from 'react'
import { X } from 'lucide-react'
import { useBodyScrollLock } from '../../../hooks/useBodyScrollLock'

const EXIT_MS = 220

interface SheetProps {
  title: string
  onClose: () => void
  /** Un envoi est en cours : la personne ne peut pas refermer, pour voir le résultat. */
  locked?: boolean
  /** `close` referme avec l'animation. */
  children: (close: () => void) => ReactNode
}

/**
 * Panneau qui monte du bas sur téléphone (fenêtre latérale sur ordinateur). <dialog> retient le focus
 * et gère Échap ; sur téléphone on le ferme aussi en tirant son en-tête vers le bas.
 */
export default function Sheet({ title, onClose, locked, children }: SheetProps) {
  const ref = useRef<HTMLDialogElement>(null)
  const drag = useRef<{ start: number; y: number; t: number; velocity: number } | null>(null)
  const [shown, setShown] = useState(false)
  useBodyScrollLock(true)

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (!dialog.open) dialog.showModal()
    const frame = requestAnimationFrame(() => setShown(true))
    return () => cancelAnimationFrame(frame)
  }, [])

  const close = () => {
    setShown(false)
    window.setTimeout(onClose, EXIT_MS)
  }

  /** Fermeture demandée par la personne (et non après un enregistrement réussi). */
  const dismiss = () => {
    if (!locked) close()
  }

  const onPointerDown = (e: PointerEvent<HTMLElement>) => {
    if ((e.target as HTMLElement).closest('button') || window.matchMedia('(min-width: 1024px)').matches) return
    e.currentTarget.setPointerCapture(e.pointerId)
    drag.current = { start: e.clientY, y: e.clientY, t: e.timeStamp, velocity: 0 }
  }

  const onPointerMove = (e: PointerEvent<HTMLElement>) => {
    const d = drag.current
    const dialog = ref.current
    if (!d || !dialog) return
    d.velocity = (e.clientY - d.y) / Math.max(1, e.timeStamp - d.t)
    d.y = e.clientY
    d.t = e.timeStamp
    const offset = e.clientY - d.start
    // Vers le haut : résistance, le panneau est déjà ouvert en entier
    dialog.style.transition = 'none'
    dialog.style.transform = `translateY(${offset > 0 ? offset : offset / 6}px)`
  }

  const onPointerUp = () => {
    const d = drag.current
    const dialog = ref.current
    if (!d || !dialog) return
    drag.current = null
    dialog.style.transition = ''
    dialog.style.transform = ''
    // La vitesse du doigt compte : un petit geste vif ferme aussi
    if (d.y - d.start + d.velocity * 150 > 110) dismiss()
  }

  return (
    <dialog
      ref={ref}
      className="admin-sheet"
      data-shown={shown}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault()
        dismiss()
      }}
      onClick={(e) => e.target === ref.current && dismiss()}
    >
      <div className="flex max-h-[inherit] flex-col lg:h-full">
        <header
          className="shrink-0 touch-none select-none border-b border-sand-200 px-4 pb-3 pt-2 lg:touch-auto lg:pt-4"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
        >
          <div className="mx-auto mb-2 h-1 w-10 rounded-full bg-sand-300 lg:hidden" aria-hidden="true" />
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-lg font-semibold text-ink">{title}</h2>
            <button type="button" onClick={dismiss} disabled={locked} aria-label="Fermer" className="admin-icon-button -mr-2">
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
          {children(close)}
        </div>
      </div>
    </dialog>
  )
}
