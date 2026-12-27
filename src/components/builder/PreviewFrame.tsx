import { useEffect, useRef, useState } from 'react'
import { Section, SectionId, toData } from '../../layout/layout'
import type { ToPreview } from './Preview'

/** La page réelle dans un cadre : à sa vraie largeur, puis réduite pour tenir à l'écran. */
export default function PreviewFrame({ sections, phone, show }: { sections: Section[]; phone: boolean; show: { id: SectionId; at: number } | null }) {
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
    const receive = (event: MessageEvent) => {
      if (event.source === frame.current?.contentWindow && event.data?.type === 'ready') setReady((n) => n + 1)
    }
    window.addEventListener('message', receive)
    return () => window.removeEventListener('message', receive)
  }, [])

  const send = (message: ToPreview) => frame.current?.contentWindow?.postMessage(message, window.location.origin)

  useEffect(() => {
    if (ready) send({ type: 'layout', layout: toData(sections) })
  }, [sections, ready])

  useEffect(() => {
    if (show) send({ type: 'show', id: show.id })
  }, [show])

  const width = phone ? 390 : 1280
  const scale = size.width ? Math.min(1, size.width / width) : 1

  return (
    <div ref={box} className="relative min-h-0 flex-1 overflow-hidden">
      <iframe
        ref={frame}
        src="/admin/apercu"
        title={phone ? 'Aperçu sur téléphone' : 'Aperçu sur ordinateur'}
        className="absolute top-0 origin-top-left border border-sand-300 bg-white shadow-elevated"
        style={{ width, height: size.height / scale, transform: `scale(${scale})`, left: (size.width - width * scale) / 2 }}
      />
    </div>
  )
}
