/** Contenu du site modifiable depuis l'admin : règles, sans React ni réseau. */

export const LOCALES = ['fr', 'en', 'it'] as const
export type Locale = (typeof LOCALES)[number]
/** `*` : les valeurs sans langue (coordonnées, année). */
export type SiteContent = Partial<Record<Locale | '*', Record<string, string>>>
export type Values = Partial<Record<Locale | '*', string>>

export interface Field {
  label: string
  /** Une seule valeur, sans langue. */
  shared?: boolean
  multiline?: boolean
  input?: 'email' | 'tel'
  /** Page légale, en texte mis en forme : son adresse sur le site. */
  page?: '/conditions' | '/confidentialite'
  help?: string
  /** Photo : clé de l'ancien réglage, affiché tant qu'aucune nouvelle photo n'est choisie. */
  photo?: 'hero_image' | 'about_image_main' | 'about_image_secondary'
}

/** Miroir de `ContentKeys.php` côté serveur. */
export const FIELDS: Record<string, Field> = {
  'hero.title': { label: 'Titre principal' },
  'hero.city': { label: 'Titre principal, seconde ligne' },
  'hero.subtitle': { label: 'Texte sous le titre', multiline: true },
  'hero.discoverTours': { label: 'Bouton des circuits' },
  'hero.bookShuttle': { label: 'Bouton de la navette' },
  'about.sectionTitle': { label: 'Titre « À propos »' },
  'about.intro': { label: 'Introduction', multiline: true },
  'about.distinction': { label: 'Citation', multiline: true },
  'about.year': { label: 'Année de début', shared: true },
  'about.since': { label: 'Légende de l’année' },
  'about.mission.title': { label: 'Titre de la mission' },
  'about.mission.description': { label: 'Mission', multiline: true },
  'about.experience.title': { label: 'Titre de l’expérience' },
  'about.experience.description': { label: 'Expérience', multiline: true },
  'trust.since2015': { label: 'Argument 1' },
  'trust.since2015Detail': { label: 'Argument 1, précision' },
  'trust.localGuides': { label: 'Argument 2' },
  'trust.localGuidesDetail': { label: 'Argument 2, précision' },
  'trust.reliableShuttle': { label: 'Argument 3' },
  'trust.reliableShuttleDetail': { label: 'Argument 3, précision' },
  'trust.languages': { label: 'Argument 4' },
  'trust.languagesDetail': { label: 'Argument 4, précision' },
  'footer.tagline': { label: 'Présentation en pied de page', multiline: true },
  'footer.ctaTitle': { label: 'Titre de l’invitation' },
  'footer.ctaDescription': { label: 'Texte de l’invitation', multiline: true },
  'footer.ctaButton': { label: 'Bouton de l’invitation' },
  'contact.phone': { label: 'Téléphone', shared: true, input: 'tel' },
  'contact.email': { label: 'E-mail', shared: true, input: 'email' },
  'contact.whatsapp': { label: 'Numéro WhatsApp', shared: true, input: 'tel', help: 'Avec l’indicatif du pays, par exemple +261 32 00 000 00.' },
  'contact.address': { label: 'Adresse', shared: true },
  'page.terms': { label: 'Conditions générales', page: '/conditions' },
  'page.privacy': { label: 'Politique de confidentialité', page: '/confidentialite' },
  'photo.hero': { label: 'Photo d’accueil', shared: true, photo: 'hero_image', help: 'Format paysage, au moins 1920 pixels de large.' },
  'photo.aboutMain': { label: 'Grande photo « À propos »', shared: true, photo: 'about_image_main', help: 'Format portrait ou carré.' },
  'photo.aboutSecondary': { label: 'Petite photo « À propos »', shared: true, photo: 'about_image_secondary' },
}

/** Les rubriques des fichiers de traduction. Miroir de `NAMESPACES` côté serveur. */
export const SECTIONS: Record<string, string> = {
  about: 'À propos',
  booking: 'Réservation',
  flights: 'Planning des vols',
  footer: 'Pied de page',
  hero: 'Accueil',
  language: 'Langue',
  legal: 'Pages légales',
  maintenance: 'Maintenance',
  navigation: 'Menu',
  shuttle: 'Navette',
  tours: 'Circuits',
  trust: 'Arguments',
  weather: 'Météo',
  welcome: 'Bienvenue',
}

export const EDITABLE_KEY = new RegExp(`^(?:${Object.keys(SECTIONS).join('|')})(?:\\.\\w+)+$`)

/** Tout texte du site est modifiable ; ceux qui n'ont pas de libellé prennent celui de leur rubrique. */
export function fieldFor(key: string, french: string): Field {
  return FIELDS[key] ?? { label: `Texte · ${SECTIONS[key.split('.')[0]] ?? key}`, multiline: french.length > 60 }
}

/* Repère invisible posé sur les textes en mode édition, pour savoir lequel on touche. */
const DIGITS = ['\u200B', '\u200C', '\u200D', '\u2060']
const MARK = /\u2063([\u200B\u200C\u200D\u2060]+)\u2063/g

export const mark = (text: string, index: number) =>
  `${text}\u2063${[...index.toString(4)].map((d) => DIGITS[Number(d)]).join('')}\u2063`
export const unmark = (text: string) => text.replace(MARK, '')
export const readMarks = (text: string) =>
  [...text.matchAll(MARK)].map((m) => parseInt([...m[1]].map((c) => DIGITS.indexOf(c)).join(''), 4))

/** Les `{{variables}}` que la nouvelle valeur a oubliées. */
export function lostPlaceholders(value: string, origin: string): string[] {
  return (origin.match(/\{\{[^}]+\}\}/g) ?? []).filter((name) => !value.includes(name))
}

/** Valeurs d'origine de ce qui n'est pas dans les fichiers de traduction. */
export const SHARED_DEFAULTS: Record<string, string> = {
  'about.year': '2015',
  'contact.phone': '+261 32 64 782 91',
  'contact.email': 'info@madabooking.mg',
  'contact.whatsapp': '+261 32 64 782 91',
}

type Tree = Record<string, unknown>

export function lookup(tree: unknown, key: string): string | undefined {
  const value = key.split('.').reduce<unknown>((node, part) => (node as Tree | undefined)?.[part], tree)
  return typeof value === 'string' ? value : undefined
}

/** Copie des traductions d'origine avec les textes personnalisés par-dessus. */
export function mergeBundle<T>(defaults: T, overrides: Record<string, string> = {}): T {
  const copy = JSON.parse(JSON.stringify(defaults)) as Tree
  for (const [key, value] of Object.entries(overrides)) {
    if (lookup(defaults, key) === undefined) continue
    const path = key.split('.')
    const last = path.pop()!
    const node = path.reduce((current, part) => current[part] as Tree, copy)
    node[last] = value
  }
  return copy as T
}

/** Ce qu'il faut enregistrer : seulement les valeurs remplies et différentes de l'origine. */
export function overridesFor(values: Values, origin: Values): Values {
  return Object.fromEntries(
    Object.entries(values)
      .map(([locale, value]) => [locale, value.trim()])
      .filter(([locale, value]) => value && value !== origin[locale as Locale]),
  )
}

/** Ce que la personne a touché depuis l'ouverture ; `null` : revenir à l'origine. */
export function changesFor(values: Values, before: Values, origin: Values): Partial<Record<Locale | '*', string | null>> {
  return Object.fromEntries(
    (Object.keys(origin) as (Locale | '*')[])
      .filter((locale) => (values[locale] ?? '').trim() !== (before[locale] ?? ''))
      .map((locale) => {
        const value = (values[locale] ?? '').trim()
        return [locale, value && value !== origin[locale] ? value : null]
      }),
  )
}

export function sameContent(a: SiteContent, b: SiteContent): boolean {
  const flat = (c: SiteContent) =>
    JSON.stringify(
      Object.entries(c)
        .flatMap(([locale, texts]) => Object.entries(texts ?? {}).map(([key, value]) => [locale, key, value]))
        .sort(),
    )
  return flat(a) === flat(b)
}

/** Langues restées à l'origine alors que le français a changé. */
export function staleLocales(values: Values, origin: Values): Locale[] {
  if (!values.fr?.trim() || values.fr.trim() === origin.fr) return []
  return (['en', 'it'] as const).filter((locale) => values[locale] === origin[locale])
}

/** La nouvelle photo, sinon l'ancien réglage, sinon rien (l'illustration). */
export function pickPhoto(custom: string | undefined, former: string | undefined, urlOf: (file: string) => string) {
  const value = custom?.trim() || former?.trim()
  if (!value) return undefined
  return /^https?:\/\//.test(value) ? value : urlOf(value)
}

const PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'image/bmp']

export function photoProblem(file: { type: string; size: number }): string {
  if (!PHOTO_TYPES.includes(file.type)) return 'Choisissez une image (JPEG, PNG, GIF, WebP ou BMP).'
  if (file.size > 10 * 1024 * 1024) return 'Photo trop lourde : 10 Mo maximum.'
  return ''
}

export function fitWithin(width: number, height: number, max: number): [number, number] {
  const ratio = Math.min(1, max / Math.max(width, height))
  return [Math.round(width * ratio), Math.round(height * ratio)]
}

/** Un JPEG peut porter sa rotation en métadonnée, que le serveur perd : on le redessine toujours. */
export const mustRedraw = (file: { type: string; size: number }, width: number, height: number) =>
  file.type === 'image/jpeg' || file.size > 1.5 * 1024 * 1024 || Math.max(width, height) > 2400

export const shortName = (name: string, extension: string) => `${name.replace(/\.\w+$/, '').slice(0, 60)}.${extension}`

/** La page dans la langue du visiteur, sinon en français, sinon dans la langue remplie. */
export function pickPage(content: SiteContent, key: string, locale: string): string {
  const order = [locale as Locale, 'fr', 'en', 'it'] as Locale[]
  return order.map((l) => content[l]?.[key]).find(Boolean) ?? ''
}

/** L'adresse saisie pour un lien, complétée ; chaîne vide si elle n'est pas acceptable. */
export function safeLink(input: string): string {
  const value = input.trim()
  if (!value || /\s/.test(value)) return ''
  if (/^(https?|mailto|tel):/i.test(value)) return value
  if (/^[a-z][\w+.-]*:/i.test(value)) return ''
  if (/^[^/]+@[^/]+$/.test(value)) return `mailto:${value}`
  return value.includes('.') ? `https://${value}` : ''
}

/** Ce qu'on garde d'une langue non enregistrée : le texte, et la version en ligne dont elle partait. */
export type Draft = Partial<Record<Locale, { text: string; base: string }>>

export function resumeDraft(draft: unknown, online: Values) {
  const values: Values = { ...online }
  const conflicts: Locale[] = []
  let touched = false
  for (const locale of LOCALES) {
    const entry = (draft as Draft | null)?.[locale]
    if (typeof entry?.text !== 'string' || entry.text === (online[locale] ?? '')) continue
    values[locale] = entry.text
    touched = true
    if (entry.base !== (online[locale] ?? '')) conflicts.push(locale)
  }
  return { values, conflicts, touched }
}

export const telHref = (phone: string) => `tel:${phone.replace(/\(0\)|[^\d+]/g, '')}`
export const whatsappHref = (phone: string) => `https://wa.me/${phone.replace(/\D/g, '')}`

/** Une réponse inattendue du serveur ne doit jamais casser le site. */
export function parseContent(data: unknown): SiteContent {
  const isObject = (v: unknown): v is Tree => !!v && typeof v === 'object' && !Array.isArray(v)
  if (!isObject(data)) return {}
  return Object.fromEntries(
    Object.entries(data)
      .filter(([, texts]) => isObject(texts))
      .map(([locale, texts]) => [
        locale,
        Object.fromEntries(Object.entries(texts as Tree).filter(([, v]) => typeof v === 'string')),
      ]),
  )
}
