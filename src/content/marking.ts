import type { PostProcessorModule } from 'i18next'
import { mark, readMarks } from './content'

const keys: string[] = []
let marking = false

/** Allumé seulement dans « Modifier le site » : le site public n'est pas touché. */
export function setMarking(on: boolean) {
  marking = on
}

export const keysIn = (text: string) => [...new Set(readMarks(text).map((index) => keys[index]))]

export const markProcessor: PostProcessorModule = {
  type: 'postProcessor',
  name: 'mark',
  process(value, key, options: { i18nResolved?: { exactUsedKey?: string } }) {
    if (!marking || typeof value !== 'string') return value
    const used = options?.i18nResolved?.exactUsedKey ?? String(Array.isArray(key) ? key[0] : key)
    let index = keys.indexOf(used)
    if (index < 0) index = keys.push(used) - 1
    return mark(value, index)
  },
}
