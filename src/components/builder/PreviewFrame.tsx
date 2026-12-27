import { useEffect, useRef, useState } from 'react'
import { SiteContent } from '../../content/content'
import { Section, SectionId, toData } from '../../layout/layout'
import type { FromPreview, ToPreview } from './Preview'

/** La page réelle dans un cadre : à sa vraie largeur, puis réduite pour tenir à l'écran. */
interface Props {
  sections: Section[]
  content: SiteContent
  locale: string
  phone: boolean
  browsing: boolean
  show: { id: SectionId; at: number } | null
  selected: string | null
  onPick: (section: string, element?: string) => void
  /** Un texte ou une photo de la page ont été touchés. */
  onEdit: (keys: string[]) => void
}

export default function PreviewFrame({ sections, content, locale, phone, browsing, show, selected, onPick, onEdit }: Props) {
  // Le dernier gestionnaire, sans réabonner l'écoute à chaque rendu
  const edit = useRef(onEdit)
  edit.current = onEdit
  const box = useRef<HTMLDivElement>(null)
  const frame = useRef<HTMLIFrameElement>(null)
  const [size, setSize] = useState({ width: 0, height: 0 })
  const [ready, setReady] = useState(0)

  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => setSize(entry.contentRect))
    observer.observe(box.current!)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    const receive = (event: MessageEvent<FromPreview>) => {
      if (event.source !== frame.current?.contentWindow) return
      if (event.data?.type === 'ready') setReady((n) => n + 1)
      else if (event.data?.type === 'pick') onPick(event.data.section, event.data.element)
      else if (event.data?.type === 'edit') edit.current(event.data.keys)
    }
    window.addEventListener('message', receive)
    return () => window.removeEventListener('message', receive)
  }, [onPick])

  const send = (message: ToPreview) => frame.current?.contentWindow?.postMessage(message, window.location.origin)

  useEffect(() => {
    if (ready) send({ type: 'layout', layout: toData(sections), content, locale, browsing })
  }, [sections, content, locale, browsing, ready])

  useEffect(() => {
    if (show) send({ type: 'show', id: show.id })
  }, [show])

  useEffect(() => {
    if (ready) send({ type: 'select', id: selected })
  }, [selected, ready])

  // Une adresse neuve à chaque entrée : une page gardée par le navigateur serait l'ancienne version du site
  const [address] = useState(() => `/admin/apercu?v=${Date.now()}`)

  // Largeur de l'écran simulé, plus les 2 px de bordure du cadre
  const width = (phone ? 390 : 1280) + 2
  const scale = size.width ? Math.min(1, size.width / width) : 1

  return (
    <div ref={box} className="relative min-h-0 flex-1 overflow-hidden">
      <iframe
        ref={frame}
        src={address}
        title={phone ? 'Aperçu sur téléphone' : 'Aperçu sur ordinateur'}
        className="absolute top-0 origin-top-left border border-sand-300 bg-white shadow-elevated"
        style={{ width, height: size.height / scale, transform: `scale(${scale})`, left: (size.width - width * scale) / 2 }}
      />
    </div>
  )
}
