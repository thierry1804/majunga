import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { keysIn, setMarking } from '../../content/marking'

/** Entoure ce qui contient un texte modifiable, y compris les fenêtres ouvertes par-dessus. */
function outline() {
  const found = new Set<Element>()
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const parent = node.parentElement
    if (!parent || parent.closest('.admin, script, style') || !keysIn(node.nodeValue ?? '').length) continue
    found.add(parent.closest('select') ?? parent)
  }
  document.querySelectorAll('input[placeholder], textarea[placeholder]').forEach((field) => {
    if (!field.closest('.admin') && keysIn(field.getAttribute('placeholder') ?? '').length) found.add(field)
  })
  document.querySelectorAll('[data-t]').forEach((element) => !found.has(element) && element.removeAttribute('data-t'))
  found.forEach((element) => element.setAttribute('data-t', ''))
}

/** Les textes touchés : ceux de l'élément entouré (ou du bouton) sous le doigt. */
export function textsAt(target: Element): string[] {
  const element = target.closest('[data-t], a, button, label, select, input, textarea, [role="button"]')
  if (!element) return []
  const attributes = ['placeholder', 'aria-label', 'title'].map((name) => element.getAttribute(name) ?? '')
  return keysIn([element.textContent, ...attributes].join(' '))
}

export function useTextMarks() {
  const { i18n } = useTranslation()

  useEffect(() => {
    // Le même signal que pour un contenu reçu du serveur
    const redraw = () => (i18n.store as unknown as { emit: (event: string) => void }).emit('added')
    setMarking(true)
    redraw() // tout redessiner avec les repères
    let frame = 0
    const schedule = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(outline)
    }
    const observer = new MutationObserver(schedule)
    observer.observe(document.body, { subtree: true, childList: true, characterData: true })
    schedule()
    return () => {
      observer.disconnect()
      cancelAnimationFrame(frame)
      setMarking(false)
      redraw()
      document.querySelectorAll('[data-t]').forEach((element) => element.removeAttribute('data-t'))
    }
  }, [i18n])
}
