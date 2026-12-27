/** Réglages d'apparence. Miroir de `LayoutRules.php`, sans React ni réseau. */

export interface Style {
  bg?: string
  color?: string
  /** Image de fond d'une section libre. */
  image?: string
  space?: 'none' | 's' | 'l' | 'xl'
  hide?: 'phone' | 'desktop'
  font?: 'display' | 'sans'
  align?: 'left' | 'center' | 'right'
  size?: 's' | 'm' | 'l'
}

const COLOUR = /^#[0-9a-f]{6}$/i
const VALUES: Record<string, (value: string) => boolean> = {
  bg: (v) => COLOUR.test(v),
  color: (v) => COLOUR.test(v),
  image: (v) => /^[\w-]{1,250}\.webp$/.test(v),
  space: (v) => ['none', 's', 'l', 'xl'].includes(v),
  hide: (v) => v === 'phone' || v === 'desktop',
  font: (v) => v === 'display' || v === 'sans',
  align: (v) => ['left', 'center', 'right'].includes(v),
  size: (v) => ['s', 'm', 'l'].includes(v),
}

/** Ce que chaque cible accepte, et les tailles permises. */
export const ALLOWED: Record<string, { keys: (keyof Style)[]; sizes?: string[] }> = {
  hero: { keys: ['hide'] },
  booking: { keys: ['bg', 'space'] },
  block: { keys: ['bg', 'space', 'hide'] },
  free: { keys: ['bg', 'color', 'image', 'space', 'hide'] },
  title: { keys: ['color', 'font', 'align'] },
  text: { keys: ['color', 'font', 'align', 'size'], sizes: ['s', 'l'] },
  image: { keys: ['align', 'size'], sizes: ['s', 'm'] },
  button: { keys: ['color', 'align', 'size'], sizes: ['l'] },
}

export function parseStyle(value: unknown, target: string): Style | undefined {
  const allowed = ALLOWED[target]
  if (!allowed || !value || typeof value !== 'object') return undefined
  const entries = allowed.keys.flatMap((key) => {
    const v = (value as Record<string, unknown>)[key]
    const ok = typeof v === 'string' && VALUES[key](v) && (key !== 'size' || allowed.sizes!.includes(v))
    return ok ? [[key, v]] : []
  })
  return entries.length ? (Object.fromEntries(entries) as Style) : undefined
}

/** Applique un changement ; `undefined` rend la valeur d'origine. */
export function withStyle<T extends { style?: Style }>(target: T, patch: Style): T {
  const style = Object.fromEntries(Object.entries({ ...target.style, ...patch }).filter(([, v]) => v !== undefined))
  const next = { ...target, style: style as Style }
  if (!Object.keys(style).length) delete (next as { style?: Style }).style
  return next
}

/** Classe qui retire un élément sur l'appareil voulu (768 px : la limite entre les deux). */
export const hideClass = (style?: Style) => (style?.hide === 'phone' ? 'max-md:hidden' : style?.hide === 'desktop' ? 'md:hidden' : '')

export const PALETTE: Record<string, string> = {
  Blanc: '#ffffff',
  Sable: '#faf7f2',
  'Sable clair': '#f5ede0',
  'Sable foncé': '#e8dcc8',
  Océan: '#145555',
  'Océan foncé': '#062626',
  Terre: '#c45c3e',
  Encre: '#2a2520',
}
export const INK = PALETTE.Encre

const luminance = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

const ratio = (a: string, b: string) => {
  const [low, high] = [luminance(a), luminance(b)].sort((x, y) => x - y)
  return (high + 0.05) / (low + 0.05)
}

/** Texte difficile à lire sur ce fond (seuil des règles d'accessibilité). */
export const lowContrast = (text: string, background: string) => ratio(text, background) < 4.5

/** Couleur d'écriture lisible sur un bouton. */
export const textOn = (background: string) => (ratio('#ffffff', background) >= ratio(INK, background) ? '#ffffff' : INK)

/** Voile posé sur une image de fond : sombre sous un texte clair, clair sous un texte foncé. */
export const veil = (text: string) => (luminance(text) > 0.4 ? 'rgba(6, 38, 38, 0.6)' : 'rgba(255, 255, 255, 0.72)')

/** La couleur vue sous le texte : le voile posé sur une image de gris moyen. */
export function underVeil(text: string) {
  const [r, g, b, alpha] = veil(text).match(/[\d.]+/g)!.map(Number)
  return '#' + [r, g, b].map((c) => Math.round(c * alpha + 128 * (1 - alpha)).toString(16).padStart(2, '0')).join('')
}

/** Un bouton de cette couleur ne se détache pas du fond. */
export const tooClose = (button: string, background: string) => ratio(button, background) < 3
