import { CSSProperties } from 'react'
import { useTranslation } from 'react-i18next'
import { ImagePlus } from 'lucide-react'
import { getImageUrl } from '../../api/madabookingApi'
import { ELEMENTS, Element, FreeSection as Section, Style, isFilled, textIn, textOn, veil } from '../../layout/layout'
import Container from '../ui/Container'

const GRID = ['mx-auto max-w-3xl', 'md:grid-cols-2', 'md:grid-cols-3', 'sm:grid-cols-2 lg:grid-cols-4']
const SPACES = { s: 'h-4', m: 'h-10', l: 'h-20' }
const TITLES = { xl: 'heading-display text-4xl md:text-6xl font-semibold', large: 'heading-display text-3xl md:text-4xl font-semibold', small: 'font-display text-xl font-semibold tracking-tight' }
const ALIGN = { left: 'text-left', center: 'text-center', right: 'text-right' }
const PLACE = { left: 'mr-auto', center: 'mx-auto', right: 'ml-auto' }

const fontClass = (style?: Style) => (style?.font === 'sans' ? '!font-sans' : style?.font === 'display' ? '!font-display' : '')

interface ContentProps {
  element: Element
  locale: string
  /** Couleur de texte de la section, s'il y en a une. */
  colour?: string
}

function Content({ element, locale, colour }: ContentProps) {
  const style = element.style
  const own = style?.color ?? colour
  const align = style?.align ? ALIGN[style.align] : ''

  switch (element.type) {
    case 'title': {
      const text = textIn(element.text, locale)
      if (!text) return null
      const Tag = element.size === 'small' ? 'h3' : 'h2'
      return (
        <Tag className={`${TITLES[element.size]} ${align} ${fontClass(style)} ${own ? '' : 'text-ink'}`} style={own ? { color: own } : undefined}>
          {text}
        </Tag>
      )
    }
    case 'text': {
      // Le serveur n'enregistre que du HTML nettoyé
      const html = textIn(element.html, locale)
      if (!html) return null
      const size = style?.size === 's' ? 'text-sm' : style?.size === 'l' ? 'text-lg md:text-xl' : ''
      const font = style?.font === 'display' ? '[&_*]:!font-display !font-display' : style?.font === 'sans' ? '[&_*]:!font-sans !font-sans' : ''
      return (
        <div
          className={`legal-prose ${align} ${size} ${font} ${own ? 'recoloured' : ''}`}
          style={own ? { color: own } : undefined}
          dangerouslySetInnerHTML={{ __html: html }}
        />
      )
    }
    case 'image': {
      if (!element.file) return null
      const width = style?.size === 's' ? 'w-1/3' : style?.size === 'm' ? 'w-2/3' : 'w-full'
      return <img src={getImageUrl(element.file)} alt={textIn(element.alt, locale)} loading="lazy" className={`block rounded-xl ${width} ${PLACE[style?.align ?? 'left']}`} />
    }
    case 'button': {
      const label = textIn(element.label, locale)
      if (!label || !element.link) return null
      const outside = element.link.startsWith('http')
      const colours: CSSProperties | undefined = style?.color ? { backgroundColor: style.color, color: textOn(style.color) } : undefined
      return (
        <div className={align}>
          <a
            href={element.link}
            {...(outside && { target: '_blank', rel: 'noopener noreferrer' })}
            style={colours}
            className={`inline-flex min-h-11 items-center justify-center rounded-lg font-medium ${
              style?.size === 'l' ? 'px-8 py-4 text-lg' : 'px-6 py-3'
            } ${colours ? 'hover:opacity-90' : 'bg-ocean-600 text-sand-50 hover:bg-ocean-700'}`}
          >
            {label}
          </a>
        </div>
      )
    }
    case 'spacer':
      return <div aria-hidden="true" className={SPACES[element.size]} />
    case 'divider':
      return <hr className="border-sand-300" />
  }
}

interface Props {
  section: Section
  /** L'aperçu montre aussi ce qui reste à remplir. */
  editing: boolean
  /** Classe des boutons menant à une section masquée sur un appareil. */
  hideClass: (link: string) => string
}

/** Section composée dans le constructeur. */
export default function FreeSection({ section, editing, hideClass }: Props) {
  const { i18n } = useTranslation()
  const locale = i18n.language.slice(0, 2)
  const image = section.style?.image
  // Sur une photo, le texte est blanc tant qu'on n'a pas choisi
  const colour = section.style?.color ?? (image ? '#ffffff' : undefined)
  const cover = image
    ? { backgroundImage: `linear-gradient(${veil(colour!)}, ${veil(colour!)}), url("${getImageUrl(image)}")` }
    : undefined

  return (
    <section id={section.id} className="section-padding bg-white bg-cover bg-center" style={cover}>
      <Container>
        <div className={`grid grid-cols-1 gap-8 lg:gap-12 ${GRID[section.columns.length - 1]}`}>
          {section.columns.map((column, index) => (
            <div key={index} className="min-w-0 space-y-4 break-words">
              {editing && !column.length && (
                <p className="rounded-lg border border-dashed border-sand-300 p-6 text-center text-sm text-ink-muted">Colonne vide</p>
              )}
              {column.map((element) => {
                const content = <Content element={element} locale={locale} colour={colour} />
                // Un bouton retiré sur un appareil ne doit pas y laisser son espace
                if (!editing) {
                  const gone = element.type === 'button' ? hideClass(element.link) : ''
                  return <div key={element.id} className={`empty:hidden ${gone}`}>{content}</div>
                }
                return (
                  <div key={element.id} data-el={element.id} className={`cursor-pointer ${element.type === 'button' ? hideClass(element.link) : ''}`}>
                    {isFilled(element) ? (
                      content
                    ) : (
                      <p className="flex items-center justify-center gap-2 rounded-lg border border-dashed border-sand-300 bg-white p-4 text-sm text-ink-muted">
                        {element.type === 'image' && <ImagePlus className="h-4 w-4" aria-hidden="true" />}
                        {ELEMENTS[element.type]} à remplir
                      </p>
                    )}
                  </div>
                )
              })}
            </div>
          ))}
        </div>
      </Container>
    </section>
  )
}
