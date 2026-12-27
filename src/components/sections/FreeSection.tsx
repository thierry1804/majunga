import { useTranslation } from 'react-i18next'
import { ImagePlus } from 'lucide-react'
import { getImageUrl } from '../../api/madabookingApi'
import { ELEMENTS, Element, FreeSection as Section, isFilled, textIn } from '../../layout/layout'
import Container from '../ui/Container'

const GRID = ['mx-auto max-w-3xl', 'md:grid-cols-2', 'md:grid-cols-3', 'sm:grid-cols-2 lg:grid-cols-4']
const SPACES = { s: 'h-4', m: 'h-10', l: 'h-20' }

function Content({ element, locale }: { element: Element; locale: string }) {
  switch (element.type) {
    case 'title': {
      const text = textIn(element.text, locale)
      if (!text) return null
      return element.size === 'large' ? (
        <h2 className="heading-display text-3xl md:text-4xl font-semibold text-ink">{text}</h2>
      ) : (
        <h3 className="font-display text-xl font-semibold text-ink">{text}</h3>
      )
    }
    case 'text': {
      // Le serveur n'enregistre que du HTML nettoyé
      const html = textIn(element.html, locale)
      return html ? <div className="legal-prose" dangerouslySetInnerHTML={{ __html: html }} /> : null
    }
    case 'image':
      return element.file ? (
        <img src={getImageUrl(element.file)} alt={textIn(element.alt, locale)} loading="lazy" className="w-full rounded-xl" />
      ) : null
    case 'button': {
      const label = textIn(element.label, locale)
      if (!label || !element.link) return null
      const outside = element.link.startsWith('http')
      return (
        <a
          href={element.link}
          {...(outside && { target: '_blank', rel: 'noopener noreferrer' })}
          className="inline-flex min-h-11 items-center justify-center rounded-lg bg-ocean-600 px-6 py-3 font-medium text-sand-50 hover:bg-ocean-700"
        >
          {label}
        </a>
      )
    }
    case 'spacer':
      return <div aria-hidden="true" className={SPACES[element.size]} />
    case 'divider':
      return <hr className="border-sand-300" />
  }
}

/** Section composée dans le constructeur. `editing` : l'aperçu montre aussi ce qui reste à remplir. */
export default function FreeSection({ section, editing }: { section: Section; editing: boolean }) {
  const { i18n } = useTranslation()
  const locale = i18n.language.slice(0, 2)

  return (
    <section id={section.id} className="section-padding bg-white">
      <Container>
        <div className={`grid grid-cols-1 gap-8 lg:gap-12 ${GRID[section.columns.length - 1]}`}>
          {section.columns.map((column, index) => (
            <div key={index} className="min-w-0 space-y-4 break-words">
              {editing && !column.length && (
                <p className="rounded-lg border border-dashed border-sand-300 p-6 text-center text-sm text-ink-muted">Colonne vide</p>
              )}
              {column.map((element) =>
                editing ? (
                  <div key={element.id} data-el={element.id} className="cursor-pointer">
                    {isFilled(element) ? (
                      <Content element={element} locale={locale} />
                    ) : (
                      <p className="flex items-center justify-center gap-2 rounded-lg border border-dashed border-sand-300 p-4 text-sm text-ink-muted">
                        {element.type === 'image' && <ImagePlus className="h-4 w-4" aria-hidden="true" />}
                        {ELEMENTS[element.type]} à remplir
                      </p>
                    )}
                  </div>
                ) : (
                  <Content key={element.id} element={element} locale={locale} />
                ),
              )}
            </div>
          ))}
        </div>
      </Container>
    </section>
  )
}
